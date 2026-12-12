'use client'

import type { ProjectItem } from '@/lib/content'
import type { GitHubRepo } from '@/lib/github'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { FadeUpItem } from '@/components/fade-up-section'
import { useLocale, useT } from '@/components/locale-provider'
import { ProjectCard } from '@/components/projects/project-card'
import { CloseIcon, SearchIcon } from '@/components/ui/icons'
import { Input } from '@/components/ui/input'
import { LoadMoreButton } from '@/components/ui/load-more-button'
import { SearchableCombobox } from '@/components/ui/searchable-combobox'
import { Skeleton } from '@/components/ui/skeleton'
import { Tilt3D } from '@/components/ui/tilt-3d'
import { clientFetchUserRepos } from '@/lib/github-client'
import { scrollToElement } from '@/lib/scroll'
import { useRowPagination } from '@/lib/use-row-pagination'

/** All sort types — the direction is embedded in the option itself (no separate ASC/DESC buttons needed). */
type SortKey
  = | 'newest'
    | 'oldest'
    | 'views'
    | 'downloads'
    | 'stars'
    | 'forks'
    | 'rating'
    | 'az'
    | 'za'

const SORT_LABEL_KEYS: Record<SortKey, string> = {
  newest: 'projects.sortNewest',
  oldest: 'projects.sortOldest',
  views: 'projects.sortViews',
  downloads: 'projects.sortDownloads',
  stars: 'projects.sortStars',
  forks: 'projects.sortForks',
  rating: 'projects.sortRating',
  az: 'projects.sortAz',
  za: 'projects.sortZa',
}

interface UserStars {
  [title: string]: { average: number, count: number }
}

const GITHUB_DOWNLOAD_OVERRIDES: Record<string, Partial<ProjectItem>> = {
  OfficeSetupWizard: {
    downloadMode: 'per-os',
    downloads: {
      windows:
        'https://github.com/tarikelertarnak/OfficeSetupWizard/releases/download/v1.0.0/OfficeSetupWizard.exe',
    },
  },
}

/** Turkish translations of GitHub repo descriptions (so EN descriptions don't show in TR locales). */
const REPO_DESCRIPTIONS_TR: Record<string, string> = {
  'Accentra':
    'Accentra - Ferdium kod tabanı üzerine inşa edilmiş çalışma alanı işletim sistemi.',
  'codehub-vsc':
    'VS Code için Terminal & AI kodlama ajan yöneticisi - tüm ajanlarınız, oturumlarınız ve projeleriniz için tek panel.',
  'TarnakLua-Roblox': 'Roblox için Lua araçları ve scriptleri.',
  'Scribd-Download':
    'Scribd belge indirici tarayıcı eklentisi - yüksek kaliteli PDF dışa aktarımı.',
  'tarikelertarnak': 'GitHub profil README\'si.',
  'tarikelertarnak.github.io': 'Kişisel portfolyo web sitesi.',
  'AI-Jailbreak': 'AI model güvenlik sınır testleri için prompt koleksiyonu.',
  'Player': 'Modern, çok platformlu medya oynatıcı — müzik, video, ses, eklentiler ve AI entegrasyonu.',
  'OfficeSetupWizard':
    'Tek tıkla Microsoft Office LTSC Professional Plus 2024 kurulum ve aktivasyonu (Office Deployment Tool sarmalayıcısı).',
}

function githubRepoToProject(repo: GitHubRepo, tr: boolean): ProjectItem {
  return {
    title: repo.name,
    description: tr
      ? (REPO_DESCRIPTIONS_TR[repo.name] ?? repo.description ?? '')
      : (repo.description ?? ''),
    projectLink: `/github/${repo.fullName}`,
    image: '',
    srcLink: repo.url,
    stars: repo.stars,
    forks: repo.forks,
    watchers: repo.watchers,
    updatedAt: repo.updatedAt,
    tags: repo.topics ?? [],
    language: repo.language,
    license: repo.license ?? null,
    ...(GITHUB_DOWNLOAD_OVERRIDES[repo.name] ?? {}),
  }
}

function readLocalStats(): Record<
  string,
  { views: number, downloads: number }
> {
  if (typeof window === 'undefined') {
    return {}
  }
  const map: Record<string, { views: number, downloads: number }> = {}
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i)
      if (key?.startsWith('project-stats:')) {
        const title = key.slice('project-stats:'.length)
        const data = JSON.parse(window.localStorage.getItem(key) ?? '{}')
        map[title] = {
          views: Number(data.views) || 0,
          downloads: Number(data.downloads) || 0,
        }
      }
    }
  }
 catch {
    /* swallow */
  }
  return map
}

export function ProjectsGrid({
  projects,
  showSearch = true,
  githubUsername,
  actions,
  paginate = true,
}: {
  projects: ProjectItem[]
  showSearch?: boolean
  githubUsername?: string
  actions?: React.ReactNode
  /**
   * `false` → "Daha Fazlasını Göster" YOK, tüm kartlar baştan görünür.
   *
   * 2026-10-07 (kullanıcı): "Projeler sayfasında daha fazlasını göster
   * olmasın, direkt hepsi görünsün; o olay ana sayfada olsun." Yani
   * sayfalamak sadece ANA SAYFA bölümüne ait, `/projects/` altında değil.
   *
   * Varsayılan `true` → ana sayfa (`ProjectsSection`) değişmeden kalır.
   */
  paginate?: boolean
}) {
  const [query, setQuery] = useState('')
  const [activeTags, setActiveTags] = useState<string[]>([])
  const [sort, setSort] = useState<SortKey>('newest')
  const [userStars, setUserStars] = useState<UserStars>({})
  const [githubRepos, setGithubRepos] = useState<ProjectItem[] | null>(
    githubUsername ? null : projects,
  )
  const [githubError, setGithubError] = useState('')
  const { t } = useT()
  const { locale } = useLocale()
  const isEn = locale === 'en'
  const isGithubLoading = Boolean(githubUsername) && githubRepos === null

  const loadGithubRepos = useCallback(async () => {
    if (!githubUsername) {
      // Show only admin projects if GitHub is not configured
      // (not []: `githubRepos ?? projects` treats an empty array as truthy, leaving the grid empty)
      setGithubRepos(projects)
      return
    }
    setGithubError('')
    setGithubRepos(null)
    try {
      const repos = await clientFetchUserRepos(githubUsername)
      const seen = new Set(projects.map(p => p.title.toLowerCase()))
      const merged: ProjectItem[] = [
        ...repos.map(r => githubRepoToProject(r, !isEn)),
      ].filter(
        // Gizlenen depolar `github-client`'da TEK yerde elenir (hem API hem
        // snapshot yolu); burada ikinci filtre yok.
        p => !seen.has(p.title.toLowerCase()),
      )
      merged.unshift(...projects)
      setGithubRepos(merged)
    }
 catch {
      setGithubError(t('github.loadErrorSection'))
      setGithubRepos(projects)
    }
  }, [githubUsername, projects, t])

  useEffect(() => {
    loadGithubRepos()
  }, [loadGithubRepos])

  // Fetch user stars in bulk
  useEffect(() => {
    fetch('/api/stars?itemType=project&list=1')
      .then(res =>
        res.ok
          ? (res.json() as Promise<{
              items: Array<{
                itemId: string
                average: number
                count: number
              }>
            }>)
          : null,
      )
      .then((d) => {
        if (!d?.items)
return
        const map: UserStars = {}
        d.items.forEach((item) => {
          map[item.itemId] = { average: item.average, count: item.count }
        })
        setUserStars(map)
      })
      .catch(() => {})
  }, [])

  // Collect all tags (admin + github topics)
  const allTags = useMemo(() => {
    const set = new Set<string>()
    projects.forEach(p => p.tags?.forEach(t => set.add(t)))
    if (githubRepos) {
      githubRepos.forEach(p => p.tags?.forEach(t => set.add(t)))
    }
    return Array.from(set).sort()
  }, [projects, githubRepos])

  const allProjects = githubRepos ?? projects

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const isVisible = (p: ProjectItem) => {
      if (p.visible === false || (p as any).isVisible === false || (p as any).hidden === true)
return false
      return true
    }
    const list = allProjects.filter((p) => {
      if (!isVisible(p))
return false
      const matchesQuery
        = !q
          || p.title.toLowerCase().includes(q)
          || p.description.toLowerCase().includes(q)
          || (p.tags ?? []).some(t => t.toLowerCase().includes(q))
      const matchesTag
        = activeTags.length === 0
          || (p.tags ?? []).some(t => activeTags.includes(t))
      return matchesQuery && matchesTag
    })

    const stats = readLocalStats()
    const sorted = [...list]
    const updated = (p: ProjectItem) =>
      p.updatedAt ? new Date(p.updatedAt).getTime() : 0
    const score = (p: ProjectItem): number => {
      switch (sort) {
        case 'views':
          return stats[p.title]?.views ?? 0
        case 'downloads':
          return stats[p.title]?.downloads ?? 0
        case 'rating':
          return userStars[p.title]?.average ?? 0
        case 'newest':
        case 'oldest':
          return updated(p)
        case 'stars':
          return p.stars ?? 0
        case 'forks':
          return p.forks ?? 0
        default:
          return 0
      }
    }
    switch (sort) {
      case 'az':
        sorted.sort((a, b) => a.title.localeCompare(b.title, 'tr'))
        break
      case 'za':
        sorted.sort((a, b) => b.title.localeCompare(a.title, 'tr'))
        break
      case 'oldest':
        sorted.sort((a, b) => score(a) - score(b))
        break
      default:
        sorted.sort((a, b) => score(b) - score(a))
    }

    /*
      ÖNE ÇIKAN (PINNED) PROJELER
      "öne çıkan (pinned) projeler her zaman en üstte (en fazla 3)".

      Neden AYRI bir sıralama değil: kullanıcı "yıldıza göre" seçtiyse
      öne çıkanlar yine üstte kalmalı — çünkü öne çıkanlık sıralamanın
      değil, seçimin bir parçası. Sıralama seçimine dokunmadan BAŞTA
      sabitlenirler, kalanlar seçilen ölçüte göre sıralanır.

      En fazla 3: ilk 3 pinned alınır (kullanıcı yanlışlıkla 8 işaretlerse
      de sayfa taşmaz). Arama/etiket filtresi devredeyken pinned'lar
      da filtreye uyar — aksi halde "sonuç yok" ekranı yanlış olurdu.
    */
    const sabit = sorted.filter(p => p.pinned).slice(0, 3)
    const digerleri = sorted.filter(p => !sabit.includes(p))
    return [...sabit, ...digerleri]
  }, [allProjects, query, activeTags, sort, userStars])

  /*
    "DAHA FAZLASINI GÖSTER" (2026-10-06, kullanıcı).

    Blog ile AYNI mantık, AYNI hook, AYNI düğme — iki bölüm ayrışamaz.
    Sütun sayısı (N) ölçülür, state "kaç satır" tutar.

    2026-10-07 (kullanıcı düzeltmesi): bu davranış artık sadece ANA SAYFA
    bölümünde. `/projects/` sayfasında `paginate={false}` geçiyor → tüm
    kartlar baştan listelenir, düğme hiç render edilmez. `gridRef` hâlâ
    bağlanıyor (ölçüm için), ama `useRowPagination` devre dışıyken
    `visible = filtered`, `remaining = 0` döner.
  */
  const {
    visible: shown,
    willOpen,
    hasMore,
    visibleCount,
    total,
    canCollapse,
    gridRef,
    loadMore,
    collapse,
  } = useRowPagination(filtered, {
    enabled: paginate,
    initialRows: 2,
    resetKey: `${query}|${sort}|${activeTags.join(',')}`,
  })

  /**
   * "Daha Az Göster" (2026-10-13, ortak yardımcıya bağlandı): listeyi ilk
   * hâline döndürür ve listenin başına YUMUŞAK kaydırır. Kaydırma hedefi
   * grid'in kendisi; konum `lib/scroll` ile hesaplanır → sayfayı kaydıran
   * `scrollIntoView` tuzağına düşmez ve hareket azaltma tercihi korunur.
   */
  const collapseAndScroll = () => {
    collapse()
    scrollToElement(gridRef.current)
  }

  return (
    <div className="flex w-full max-w-6xl flex-col gap-6">
      {showSearch && (
        <div className="flex w-full flex-col gap-3">
          {/* Search — below the title, above the filters */}
          <Input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={t('projects.search')}
            aria-label={t('projects.search')}
            className="h-11 w-full"
            startContent={<SearchIcon size={16} />}
          />

          {/* Sorting + tag filter + counter */}
          <div className="flex w-full flex-row flex-wrap items-center gap-2">
            <SearchableCombobox
              options={(Object.keys(SORT_LABEL_KEYS) as SortKey[]).map(v => ({
                value: v,
                label: t(SORT_LABEL_KEYS[v]),
              }))}
              selected={[sort]}
              onSelect={v => setSort(v as SortKey)}
              onClear={() => setSort('newest')}
              placeholder={t('projects.sort')}
              searchPlaceholder={t('projects.searchSort')}
              /* label-content-name-mismatch: görünür seçili değer ("En Yeni")
                 erişilebilir adın içinde geçmeli; sabit "Sırala" yetmiyor. */
              ariaLabel={`${t('projects.sort')}: ${t(SORT_LABEL_KEYS[sort])}`}
            />
            {allTags.length > 0 && (
              <SearchableCombobox
                multiple
                options={allTags.map(tag => ({
                  value: tag,
                  label: `#${tag}`,
                }))}
                selected={activeTags}
                onSelect={v =>
                  setActiveTags(prev =>
                    prev.includes(v)
                      ? prev.filter(x => x !== v)
                      : [...prev, v],
                  )}
                onClear={() => setActiveTags([])}
                placeholder={t('projects.allTags')}
                searchPlaceholder={t('projects.searchTag')}
                ariaLabel={t('projects.allTags')}
                showAllOption
                allLabel={t('combobox.all')}
                badge={activeTags.length}
              />
            )}
            <span className="ml-auto text-sm font-medium text-foreground/70">
              {filtered.length}
{' '}
{filtered.length === 1 ? t('projects.foundOne') : t('projects.found')}
            </span>
          </div>

          {/* Active filter chips — clicked tags, removed with an x */}
          {activeTags.length > 0 && (
            <div className="flex flex-row flex-wrap items-center gap-1.5">
              {activeTags.map(tag => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-1 text-[11px] font-medium text-primary"
                >
                  #
{tag}
                  <button
                    type="button"
                    onClick={() =>
                      setActiveTags(prev => prev.filter(x => x !== tag))}
                    aria-label={`${t('projects.removeTag')} ${tag}`}
                    className="-mr-1 grid h-4 w-4 cursor-pointer place-items-center rounded-full transition-colors hover:bg-primary/20"
                  >
                    <CloseIcon size={11} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {githubError && (
        <p className="text-center text-danger text-sm">{githubError}</p>
      )}

      {/*
        2026-12-07 (Boss): GitHub depoları yüklenirken sayfa önce
        `githubRepos = null` + `allProjects = projects` (boş) durumundaydı →
        "Henüz proje yok." yanıp sonra kartlar geliyordu. Artık yükleme
        boyunca "Henüz proje yok" YERİNE iskelet gösteriliyor; boş uyarı
        yalnızca yükleme BİTTİĞİNDE ve gerçekten liste boşsa çıkıyor.
      */}
      {isGithubLoading ? (
        <div
          aria-busy="true"
          aria-live="polite"
          className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6"
        >
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={`skeleton-${i}`}
              className="flex flex-col gap-3 rounded-xl border border-foreground/10 p-4"
            >
              <Skeleton className="aspect-video w-full rounded-lg" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-foreground-500 py-10 text-center">
          {t('projects.empty')}
        </p>
      ) : (
        <div
          ref={gridRef}
          data-paged-grid
          className="grid w-full scroll-mt-24 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6"
        >
          {shown.map(project => (
            <FadeUpItem key={project.title} className="h-full">
              <Tilt3D className="h-full">
                <ProjectCard project={project} />
              </Tilt3D>
            </FadeUpItem>
          ))}
        </div>
      )}

      {/* "Daha Fazlasını Göster (+N) · görünen/toplam" — grid ile arası
          `--section-gap`. Tümü açıkken aynı düğme "Daha Az Göster"e döner. */}
      {(hasMore || canCollapse) && (
        <LoadMoreButton
          visible={visibleCount}
          total={total}
          opening={willOpen}
          expanded={!hasMore && canCollapse}
          onClick={hasMore ? loadMore : collapseAndScroll}
        />
      )}

      {actions}
    </div>
  )
}
