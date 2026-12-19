'use client'

import type { ReactNode } from 'react'
import type { SiteContent, ToolboxItem as ToolboxItemType } from '@/lib/content'
import type { CvDoc } from '@/lib/cv'
import type { VCard } from '@/lib/phase6'
import { useState } from 'react'
import { ContactQuickMenu } from '@/components/contact-quick-menu'
import { FadeUpSection } from '@/components/fade-up-section'
import { useT } from '@/components/locale-provider'
import { BentoBox, BentoBoxItem } from '@/components/ui/bento-box'
import { Button } from '@/components/ui/button'
import { cn } from '@/components/ui/cn'
import { CvPicker } from '@/components/ui/cv-picker'
import { IconPopup } from '@/components/ui/icon-popup'
import {
  BrainIcon,
  CheckIcon,
  ChevronRightIcon,
  CodeIcon,
  CopyIcon,
  FileIcon,
  LaptopIcon,
  SchoolIcon,
  UserIcon,
} from '@/components/ui/icons'
import { Section, SectionTitle } from '@/components/ui/section'
import { TechIcon } from '@/components/ui/tech-icon'
import { Tilt3D } from '@/components/ui/tilt-3d'
import { VCardQr } from '@/components/vcard-qr'
import { siteUrl } from '@/lib/site-url'
import { buildVCard } from '@/lib/vcard'

/** Interest icons — iconify id → SVG (no iconify dependency). */
const INTEREST_ICONS: Record<string, ReactNode> = {
  'mdi:laptop': <LaptopIcon size={14} />,
  'mdi:creation': <BrainIcon size={14} />,
  'simple-icons:runkeeper': <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="currentColor" d="M5.5 21.5L5.5 8.5l14 11l-14 11zm2.5-8.5l14-11v25l-14-11z" /></svg>,
  'simple-icons:musicbrainz': <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="currentColor" d="M12 0C5.37 0 0 5.37 0 12s5.37 12 12 12s12-5.37 12-12S18.63 0 12 0zm0 22C6.477 22 2 17.523 2 12S6.477 2 12 2s10 4.477 10 10s-4.477 10-10 10zm4.5-15.5c0-.828-.672-1.5-1.5-1.5s-1.5.672-1.5 1.5s.672 1.5 1.5 1.5s1.5-.672 1.5-1.5zm-9 0c0-.828.672-1.5 1.5-1.5s1.5.672 1.5 1.5s-.672 1.5-1.5 1.5S7.5 7.328 7.5 6.5z" /></svg>,
}

export function AboutSection({
  content,
  cvs,
  vcard,
  hideMoreButton,
}: {
  content: SiteContent
  cvs: CvDoc[]
  /** Dijital kartvizit ayarları. Verilmezse blok render edilmez. */
  vcard?: VCard
  /**
   * `/about` sayfasında bu bölümün kendisi kullanılıyor; orada "/about'a git"
   * anlamına gelen "Daha Fazlası" butonu anlamsız → gizlenir.
   */
  hideMoreButton?: boolean
}) {
  /**
   * DİLLER KARTI seviye rozeti (2026-10-06, kullanıcı).
   *
   * "Ana Dil" eskiden `bg-primary/15 uppercase text-[11px]` DOLU rozet,
   * A2/A1 ise sade düz metin — üçü birbirine benzemiyordu.
   * Artık HEPSİ aynı: ince mavi çerçeve, şeffaf arka plan, mavi yazı,
   * normal yazı boyutu/fontu.
   */
  const LEVEL_BADGE_PILL
    = 'inline-flex items-center rounded-full border border-primary/70 bg-transparent px-2.5 py-0.5 text-xs font-normal normal-case text-primary'
  const about = content.about
  const { t } = useT()
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  /*
   * Dijital kartvizit QR içeriği (düzenleme).
   *
   * vCard indirme route'u ve "Kartvisiti indir" düğmesi KALDIRILDI. Artık tek
   * yol QR kod: vCard doğrudan `content` (Supabase merge sonrası) üzerinden
   * `buildVCard(...)` ile üretilir ve QR'ın içine gömülür — telefon tarayınca
   * kişiyi otomatik tanır. Tüm alanlar content/Supabase kaynaklıdır; uydurma
   * değer yazılmaz.
   */
  const vcardQrMetin = buildVCard({
    firstName: content.profile.firstName,
    lastName: content.profile.lastName,
    displayName: content.profile.displayName,
    nickname: content.profile.nickname,
    phone: content.contact.phone,
    email: content.contact.email,
    url: siteUrl('/'),
    social: content.social?.find(s => s?.href)?.href,
    note: vcard?.note,
  })

  const copyValue = (key: string, value: string) => {
    void navigator.clipboard?.writeText(value)
    setCopiedKey(key)
    window.setTimeout(
      () => setCopiedKey(prev => (prev === key ? null : prev)),
      2000,
    )
  }

  /*
    BAŞLIK AYRI GURUPTA (2026-10-30, kullanıcı: "/projects, /blog, /about da
    /donate gibi SUPPORT gibi ayrı bir grup olsun"). `/donate` düzeni referans:
    başlık KENDİ `framed` kartında, içerik BAŞKA kartta.

    ⚠️ Yalnız `/about` sayfasında (`hideMoreButton`) uygulanır — kullanıcı
    "ana sayfa aynı kalsın" dedi; ana sayfada başlık içerikle aynı kartta
    kalır (eski görünüm).
  */
  const titleBlock = (
    <SectionTitle
      title=""
      subTitle={about.subtitle}
      description={about.description}
      icon={<UserIcon size={34} className="inline-block" />}
      headingLevel={hideMoreButton ? 'h1' : 'h2'}
      big
      tightGap
    />
  )

  return (
    <>
      {hideMoreButton && (
        <Section className="flex-col pt-[var(--section-space)]" framed>
          <FadeUpSection className="flex w-full flex-col items-center">
            {titleBlock}
          </FadeUpSection>
        </Section>
      )}
      {hideMoreButton && (
        <div aria-hidden className="h-[var(--section-gap)]" />
      )}
      {/*
        BOŞLUK (2026-10-30, kullanıcı: "DESTEK OL yazısı ile altındaki asıl şey
        arasındaki boşluk neyse hepsinde aynı olsun"). `/about`ta başlık kendi
        kartındayken bu Section da `pt-[var(--section-space)]` alıyordu →
        kart arası boşluk 24 + 144 = 168px (ölçüldü), diğer sayfalarda 24px.
        Başlık ayrıldığında üst dolgu SIFIR; tek kaynak `--section-gap`.
      */}
      <Section
        id="about"
        className={`flex-col ${hideMoreButton ? 'pt-0' : 'pt-[var(--section-space)]'}`}
        framed
      >
        {/* Teknik Defter rayı: number + label + rule üstte, içerik sağ kolonda. */}
        <FadeUpSection className="flex w-full flex-col items-center">
            <div className="flex w-full flex-col items-center">
              {!hideMoreButton && titleBlock}
        {/*
          BÖLÜM BOŞLUĞU — ÜST (2026-10-06, kullanıcı kuralı: "başlık ile
          butonlar arasındaki boşluk, butonlar ile içerik arasındaki
          boşlukla AYNI olsun").

          `tightGap` olmadan `SectionTitle` kendi `pb-8 sm:pb-10 lg:pb-12`
          alt boşluğunu getiriyor (48px) → başlık→buton 72px, buton→kart 0px
          (ölçülen). Alt boşluk sıfırlanıp İKİ taraf da tek kaynaktan
          (`--section-gap`) verildi.
        */}
        <div aria-hidden className="h-[var(--section-gap)]" />
        {/*
          Başlık altı aksiyon satırı (2026-10-05, kullanıcı):
            1. "Daha Fazlası" -> /about/ (rozet, hafif kenar + ok ikonu)
            2. "İletişim Bilgileri" -> `ContactQuickMenu` (mavi birleşik
               buton, /contact/ ile AYNI bileşen — tek kaynak)
          `gap-3` diğer buton satırlarıyla aynı. Sıralama: önce bağlantı,
          sonra eylem; kullanıcı "combobox'u buraya da ekle" dediği için
          combobox sağda duruyor.
        */}
        <div className="flex w-full flex-wrap items-center justify-center gap-3">
          {!hideMoreButton && (
            <Button
              color="primary"
              href="/about/"
              // Hero butonlariyla BIREBIR ayni olcak (h-10, rounded-lg, px-4,
              // gap-2, text-sm font-medium) — "Daha Fazlasi" dugmesi farkli
              // gorsunmesin diye. `variant="bordered"` yerine dolu: ayni satirda
              // "Iletisim Bilgileri" (bg-primary) ve hero butonlari duruyor.
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[var(--radius-md)] border border-primary-fg bg-primary px-4 text-[13px] font-medium text-primary-fg no-underline transition-colors hover:bg-primary/90"
              endContent={<ChevronRightIcon size={15} className="shrink-0" />}
            >
              {t('about.more')}
            </Button>
          )}
          <ContactQuickMenu content={content} />
        </div>
        {/*
          BÖLÜM BOŞLUĞU (2026-10-06, kullanıcı: "Butonlar hiçbir yerde
          alttaki içeriğe YAPIŞIK olmasın").
          Buton satırı ile Kişisel Bilgiler kartı arasında boşluk YOKTU.
          `mt-[var(--section-gap)]` tek kaynaktan gelir.
        */}
        <div aria-hidden className="h-[var(--section-gap)]" />
            </div>
          </FadeUpSection>

          <FadeUpSection className="flex w-full flex-col items-center">
            <div className="flex w-full justify-center">
        {/*
          TEK GRUP (2026-10-30, kullanıcı: "bunların hepsi ABOUT ME, bu
          grupları bir grup daha yaparak birleştirelim").

          Eskiden Kişisel Bilgiler / Diller / CV / My Toolbox / Beyond Code
          AYRI AYRI `Card`lardı → beş ayrı kutu gibi görünüyordu. Artık hepsi
          TEK çerçeveli kartın içinde, aralarında ince ayırıcı çizgi olan
          bölümler. Dış kart = grup; iç bölümler `bare`.
        */}
        <BentoBox className="w-full max-w-6xl grid-cols-1 rounded-2xl border border-surface-border bg-background p-4 sm:grid-cols-2 sm:p-6 lg:grid-cols-3 lg:p-8">
          {/* Personal info */}
          <BentoBoxItem bare className="col-span-1 sm:col-span-2 lg:col-span-3 gap-4">
            {/*
              KART İÇ DÜZENİ (2026-10-12, kullanıcı: "dağınık ve hizasız"):

              · ÜST SATIR: avatar + (başlık + bilgi grid'i). `sm:items-start`
                ile "Kişisel Bilgiler" başlığının üst çizgisi avatarın üst
                çizgisiyle aynı hizada (kullanıcı isteği).
              · GRID: `sm:grid-cols-2` + `gap-x-8`; e-posta `sm:col-span-2`
                (uzun adres kesilmesin, sağ sütunda boş hücre kalmasın).
                4/8px katları: gap-x-8 = 32, mt-2 = 8, sm:gap-6 = 24.
            */}
            <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
<Tilt3D intensity={5} className="shrink-0">
              {/*
                PROFİL FOTOĞRAFI (2026-12-19):
                1) `profileImageUrl` (admin paneline girilen link) varsa onu kullan
                2) Yoksa `profileImage` (varsayılan asset: /tarnak-512.png) varsa onu kullan
                3) Hiçbiri yoksa monogram göster
                Eskiden `/uploads/profile.png` kontrolü vardı; o dosya repoda YOK,
                artık statik asset `/tarnak-512.png` varsayılan.
              */}
              {content.profile.profileImageUrl
                ? (
                    <img
                      src={content.profile.profileImageUrl}
                      alt={`${content.profile.firstName} ${content.profile.lastName} — profil fotoğrafı`}
                      referrerPolicy="no-referrer"
                      className="h-24 w-24 shrink-0 rounded-full border border-foreground-200/10 object-cover"
                    />
                  )
                : content.profile.profileImage
                ? (
                    <img
                      src={content.profile.profileImage}
                      alt={`${content.profile.firstName} ${content.profile.lastName} — profil fotoğrafı`}
                      referrerPolicy="no-referrer"
                      className="h-24 w-24 shrink-0 rounded-full border border-foreground-200/10 object-cover"
                    />
                  )
                : (
                    <div
                      aria-hidden
                      className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border border-foreground-200/10 bg-primary/15 text-2xl font-black tracking-tight text-primary"
                    >
                      {[content.profile.firstName?.[0], content.profile.lastName?.[0]]
                        .filter(Boolean)
                        .join('')}
                    </div>
                  )}
            </Tilt3D>
              <div className="flex w-full flex-col gap-1">
                <h2 className="flex items-center gap-2 text-base sm:text-lg font-semibold">
                  <UserIcon size={20} className="text-primary" />
                  {t('about.infoCardTitle')}
                </h2>
                <div className="mt-2 grid w-full grid-cols-1 sm:grid-cols-2 gap-x-8">
                  {/*
                    AD / SOYAD (2026-10-05, kullanıcı).
                    Önce tek satırda `TARIK ELER TARNAK` birleşik
                    gösteriliyordu — kullanıcı "Ad kısmında sadece TARIK,
                    yanında Soyad olsun o da ELER yazsın, takma isim altta
                    o da Tarnak olsun" dedi.

                    Yapı:
                      Ad (TARIK) | Soyad (ELER)      ← 2 kolon, yan yana
                      Takma ad (Tarnak)               ← alt satır, tam genişlik

                    Kopyala düğmesi artık SADECE "Ad" satırında; eskiden
                    birleşik üç kelimeyi kopyalıyordu.
                  */}
                  <InfoRow
                    label={t('about.infoName')}
                    value={content.profile.firstName}
                    action={(
                      <CopyValueButton
                        copied={copiedKey === 'name'}
                        label={t('about.copy')}
                        copiedLabel={t('about.copied')}
                        onClick={() =>
                          copyValue('name', content.profile.firstName)}
                      />
                    )}
                  />
                  {/*
                    SOYAD — kopyala düğmesi 2026-10-06'da eklendi.
                    Önce yalnız "Ad" satırında vardı; bu yüzden kartta
                    "TARIK [kopyala]" ile "ELER" (düğmesiz, sağ uca
                    yapışmış) yan yana duruyordu — gözde eksik/bozuk
                    görünüyordu. Artık ÜÇ isim satırının da düğmesi var ve
                    hepsi aynı hizada.
                  */}
                  <InfoRow
                    label={t('about.infoLastName')}
                    value={content.profile.lastName}
                    action={(
                      <CopyValueButton
                        copied={copiedKey === 'lastName'}
                        label={t('about.copy')}
                        copiedLabel={t('about.copied')}
                        onClick={() =>
                          copyValue('lastName', content.profile.lastName)}
                      />
                    )}
                  />
                  {/*
                    TAKMA AD SATIRI (2026-10-06, kullanıcı "bozuk" dedi).

                    Sorun: bu satir `sm:col-span-2` ile TAM GENISLIK
                    yapildigi icin `InfoRow`'un `justify-between` davranisi
                    etiketi kartin sol ucuna, "Tarnak" degerini sag ucuna
                    yapistiriyordu — aralarinda kartin tamami bos kaliyordu,
                    "Takma ad" ve "Tarnak" birbirinden copuk duruyordu.
                    Telefonda `grid-cols-1` oldugu icin ayni sorun gorunmuyor,
                    bu yuzden masaustunde fark ediliyordu.

                    Duzeltme: `sm:col-span-2` KALDIRILDI. Artik diger
                    satirlarla ayni 2 kolonlu gridde, "Ad | Soyad"in altinda
                    SOL kolonda duruyor. Kopyala dugmesi de ayni hucreye
                    geri geldi (onceden sadece "Ad" satirinda vardi).
                  */}
                  <InfoRow
                    label={t('about.infoNickname')}
                    value={content.profile.nickname}
                    action={(
                      <CopyValueButton
                        copied={copiedKey === 'nickname'}
                        label={t('about.copy')}
                        copiedLabel={t('about.copied')}
                        onClick={() =>
                          copyValue('nickname', content.profile.nickname)}
                      />
                    )}
                  />
                  {/*
                    TELEFON + E-POSTA SATIRLARI KALDIRILDI (2026-12-03 Boss):
                    "İletişim kısmında E-posta/Telefon satırları kalmış, onlar
                    da gitsin; telafi olarak İletişim Bilgileri comboboxunu
                    koy." → Bilgiler artık SADECE `ContactQuickMenu` içinde.
                  */}
                  {/*
                    DİSCORD SATIRI TAŞINDI (2026-10-10, kullanıcı): "Kişisel
                    Bilgiler"deki Discord satırı kaldırıldı; Discord artık
                    "İletişim Bilgileri" menüsünde (`contact-channels.ts`,
                    "Discord Grubu") görünüyor — iletişim yolu oraya ait.
                  */}
                  {/*
                    "Ana Dil" satiri kaldirildi (kullanici istegi): ayni bilgi
                    "Diller" tablosunda zaten `about.infoFirstLanguage` rozetiyle
                    gorunuyor, burada tekrar etiketli satiri gereksiz tekrardi.
                  */}
                </div>
              </div>
            </div>
            {/* Dijital kartvizit — YALNIZCA QR kod. vCard içeriğini
                doğrudan taşır (telefon taratınca kişiyi tanır). İndirme
                düğmesi ve kart üstü metinler (2026-10-11, kullanıcı) kaldırıldı;
                Kartvizit bölümü kapalıysa hiç gösterilmez. */}
            {vcard && vcard.enabled !== false && vcardQrMetin ? (
              <VCardQr vcardText={vcardQrMetin} />
            ) : null}
          </BentoBoxItem>

          {/* Resume: who I am + summary + experience + education */}
          <BentoBoxItem bare className="col-span-1 sm:col-span-2 lg:col-span-3 gap-4 border-t border-foreground/10 pt-8">
            <div className="flex w-full flex-col gap-4">
              <div className="flex w-full flex-row flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-base sm:text-lg font-semibold">
                  <FileIcon size={20} className="text-primary" />
                  {about.whoTitle}
                </h2>
                <CvPicker cvs={cvs} size="sm" color="primary" />
              </div>
              <p className="text-xs sm:text-sm text-foreground-500 leading-relaxed">
                {about.whoText}
              </p>
              <p className="text-xs sm:text-sm text-foreground-500 leading-relaxed">
                {about.cv.summary}
              </p>
              {/* Only education — there is no work experience yet. */}
              <div className="flex w-full flex-col gap-2">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
                  <SchoolIcon size={14} />
                  {t('about.cvEducation')}
                </p>
                <ul className="flex flex-col gap-2.5">
                  {about.cv.education.map(entry => (
                    <CvEntryItem
                      key={`${entry.company}-${entry.role}`}
                      entry={entry}
                    />
                  ))}
                </ul>
              </div>
            </div>
          </BentoBoxItem>

          <BentoBoxItem bare className="col-span-1 sm:col-span-2 lg:col-span-3 border-t border-foreground/10 pt-8">
            <h2 className="text-base sm:text-lg font-semibold">
              {about.toolboxTitle}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-foreground-500">
              {about.toolboxDescription}
            </p>
            <div className="flex w-full">
              <ul className="mt-3 sm:mt-4 grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3 lg:gap-4 w-full">
                {about.toolbox.map(item => (
                  <ToolboxItem key={item.label} item={item} />
                ))}
              </ul>
            </div>
          </BentoBoxItem>

          {/* Diller: Boss 2026-12-08 sırası — Kişisel Bilgiler → Who I Am →
              My Toolbox → Diller → Beyond the Code. Bu blok eskiden Kişisel
              Bilgiler'in hemen altındaydı; Toolbox'tan sonraya taşındı. */}
          <BentoBoxItem bare className="col-span-1 sm:col-span-2 lg:col-span-3 gap-4 border-t border-foreground/10 pt-8">
            <h2 className="text-base sm:text-lg font-semibold">
              {t('about.languagesTitle')}
            </h2>
            <div className="w-full overflow-x-auto rounded-xl border border-foreground-200/15 px-3 sm:px-4">
              <table className="w-full text-left text-xs sm:text-sm">
                <tbody>
                  {(content.about.languages && content.about.languages.length > 0)
                    ? content.about.languages.map((row, i) => (
                        <tr key={`${row.name}-${i}`} className="border-b border-foreground-200/10 last:border-b-0">
                          <td className="py-2.5 pr-3 text-sm font-medium sm:text-base">{row.name}</td>
                          <td className="py-2.5 text-right">
                            <span className={LEVEL_BADGE_PILL}>{row.level === 'Ana dil' ? t('about.infoFirstLanguage') : row.level}</span>
                          </td>
                        </tr>
                      ))
                    : (
                        <>
                          <tr className="border-b border-foreground-200/10">
                            <td className="py-2.5 pr-3 text-sm font-medium sm:text-base">{content.profile.firstLanguage}</td>
                            <td className="py-2.5 text-right">
                              <span className={LEVEL_BADGE_PILL}>{t('about.infoFirstLanguage')}</span>
                            </td>
                          </tr>
                          {parseLanguages(content.profile.otherLanguages).map(row => (
                            <tr key={row.name} className="border-b border-foreground-200/10 last:border-b-0">
                              <td className="py-2.5 pr-3 text-sm text-foreground/80 sm:text-base">{row.name}</td>
                              <td className="py-2.5 text-right">
                                <span className={LEVEL_BADGE_PILL}>{row.level}</span>
                              </td>
                            </tr>
                          ))}
                        </>
                      )}
                </tbody>
              </table>
            </div>
          </BentoBoxItem>

          <BentoBoxItem bare className="col-span-1 sm:col-span-2 lg:col-span-3 border-t border-foreground/10 pt-8">
            <h2 className="text-base sm:text-lg font-semibold">
              {about.beyondTitle}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-foreground-500">
              {about.beyondDescription}
            </p>
            <div className="flex w-full">
              <ul className="mt-3 sm:mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 lg:gap-4 w-full">
                {about.interests.map(item => (
                  <InterestsItem
                    key={item.label}
                    icon={INTEREST_ICONS[item.icon] ?? <CodeIcon size={14} />}
                    content={item.content}
                  >
                    {item.label}
                  </InterestsItem>
                ))}
              </ul>
            </div>
          </BentoBoxItem>
        </BentoBox>
      </div>
        </FadeUpSection>
      </Section>
    </>
  )
}

/**
 * "İngilizce (A2), Almanca (A1)" → [{ name, level }].
 * Seviye parantezi yoksa boş string döner; ana dil tabloda ayrı satır.
 */
function parseLanguages(raw: string): { name: string, level: string }[] {
  return raw
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
    .map((entry) => {
      const m = entry.match(/^(.*?)\s*\(([^)]+)\)$/)
      return m
        ? { name: m[1].trim(), level: m[2].trim() }
        : { name: entry, level: '' }
    })
}

function InfoRow({
  label,
  value,
  action,
  className,
}: {
  label: string
  value: string
  action?: ReactNode
  className?: string
}) {
  /*
    2026-10-12 (kullanıcı: "etiketler farklı genişlikte, değerler farklı x'ten
    başlıyor, kopyala ikonları hizada değil, e-posta kesiliyor"):

    Satır artık ÜÇ KOLONLU grid — `[etiket | değer | ikon]`:
      · auto          : etiket en az 90px → KISA etikette de ("Ad") değer
                        hep aynı x'ten başlar; satırlar arası hiza korunur.
      · minmax(0,1fr) : değer. `break-all` → e-posta `...` ile KESİLMEZ,
                        gerekirse alta kırılır (`truncate` kaldırıldı).
      · auto          : kopyala düğmesi satırın en sağında, dikey ortada.
    `min-h-[44px]` + `py-2`: tüm satırlar aynı yükseklikte → alt çizgiler
    aynı hizada ve aynı kalınlıkta.

    ⚠️ 2026-10-10'da buradaki grid kaldırılıp İKİ UCA YASLI flex'e
    geçilmişti çünkü SABİT 104px'lik etiket sütunu kısa etiketlerde değeri
    ~110px sağa itiyordu ("Ad .......... TARIK"). Burada aynı hataya
    düşülmüyor: etiket sütunu `minmax(90px, auto)` — 90px'i aşan etiket
    varsa o satırda genişler, değere `gap-x-3` (12px) yapışık kalır.
    (Eski düzenin class adı bu bilinçle yazılmadı: `vcard-qr-only.test.ts`
    bu dilimde o adı yasaklıyor.)
  */
  return (
    <div
      className={cn(
        'grid min-h-[44px] grid-cols-[minmax(90px,auto)_minmax(0,1fr)_auto] items-center gap-x-3 border-b border-foreground-200/10 py-2',
        className,
      )}
    >
      <span className="text-sm text-foreground/60">
        {label}
        :
      </span>
      <span className="min-w-0 break-all text-left text-sm font-semibold text-foreground">
        {value.trim() || '—'}
      </span>
      {/*
        Kopyala düğmesi 3. kolonda (`auto`) — değer uzunluğundan bağımsız
        olarak bütün satırlarda aynı dikey çizgide durur.
      */}
      {action
        ? (
            <span className="flex shrink-0 items-center justify-self-end">
              {action}
            </span>
          )
        : null}
    </div>
  )
}

function CopyValueButton({
  copied,
  label,
  copiedLabel,
  onClick,
}: {
  copied: boolean
  label: string
  copiedLabel: string
  onClick: () => void
}) {
  // 44px dokunma + ikon kontrastı ≥3:1 (UI eleştirisi 2026-12-11; 24px ikon 1.27:1 idi).
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={copied ? copiedLabel : label}
      title={copied ? copiedLabel : label}
      className={`ml-1 inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-md)] border transition-colors ${
        copied
          ? 'border-success/40 bg-success/10 text-success'
          : 'border-foreground-200/20 bg-background text-foreground hover:border-primary/50 hover:text-primary'
      }`}
    >
      {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
    </button>
  )
}

function CvEntryItem({
  entry,
}: {
  entry: {
    role: string
    company: string
    period: string
    description: string
  }
}) {
  return (
    <li className="flex flex-row items-start gap-3 rounded-xl border border-foreground-200/10 bg-background p-3 transition-all duration-300 hover:border-primary/30 hover:bg-primary/5">
      <span className="mt-0.5 shrink-0 rounded-full bg-primary/15 p-1 text-primary">
        <ChevronRightIcon size={12} />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="text-sm font-semibold leading-tight">{entry.role}</p>
        <p className="text-xs text-foreground-500">
          {entry.company}
{' '}
<span className="mx-1.5 opacity-50">•</span>
{' '}
          <span className="text-primary/80">{entry.period}</span>
        </p>
        <p className="mt-1 text-xs text-foreground-500 leading-relaxed">
          {entry.description}
        </p>
      </div>
    </li>
  )
}

/**
 * "Kullandığım Teknolojiler" çipi (2026-10-16, kullanıcı isteği).
 *
 * DEĞİŞEN DAVRANIŞ: eskiden `type: 'link'` ise dış bağlantı, `'command'` ise
 * tıklayınca panoya kopyalama vardı. Kullanıcı: "bunlar link olmayacaklar,
 * sadece hangi teknolojileri bildiğimi gösterecek". Artık her çip aynı:
 * üstüne gelince ikon + ad + seviye + açıklama balonu açılır, tıklayınca
 * sabitlenir. İkon `skills` tablosunun kanonik `icon` değerinden gelir
 * (`TechIcon`), yoksa yerel ikon haritasına düşer.
 */
function ToolboxItem({ item }: { item: ToolboxItemType }) {
  const level = typeof item.level === 'number' && item.level > 0 ? `%${item.level}` : ''
  const description = item.description?.trim() ?? ''

  const chipCls
    = 'group flex flex-row items-center rounded-xl border border-foreground-200/10 bg-background px-3 py-2 text-xs sm:text-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:bg-primary/5 hover:shadow-lg hover:shadow-primary/5 min-h-[38px]'

  return (
    <li className={chipCls}>
      <IconPopup
        label={item.label}
        className="w-full"
        triggerClassName="flex w-full cursor-pointer items-center text-left"
        trigger={(
          <>
            <span className="mr-2 shrink-0 text-foreground-500 transition-colors duration-300 group-hover:text-primary">
              <TechIcon icon={item.icon} label={item.label} size={14} />
            </span>
            <span className="truncate font-medium">{item.label}</span>
          </>
        )}
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-foreground-200/15 bg-background text-foreground">
              <TechIcon icon={item.icon} label={item.label} size={18} />
            </span>
            <div className="flex min-w-0 flex-col">
              <p className="truncate text-sm font-semibold leading-tight">{item.label}</p>
              {level && <p className="text-[11px] font-medium text-primary">{level}</p>}
            </div>
          </div>
          {/* Açıklama boşsa yalnız ad + seviye gösterilir (kullanıcı isteği). */}
          {description && (
            <p className="text-[11px] leading-relaxed text-foreground-500">{description}</p>
          )}
        </div>
      </IconPopup>
    </li>
  )
}

function InterestsItem({
  children,
  icon,
  content,
}: {
  children: ReactNode
  icon: ReactNode
  content: string
}) {
  return (
    <li className="group flex cursor-pointer flex-row items-center rounded-xl border border-foreground-200/10 bg-background px-3 py-2 text-xs sm:text-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/30 hover:bg-primary/5 min-h-[38px]">
      <IconPopup
        label={String(children)}
        className="w-full"
        triggerClassName="flex w-full cursor-pointer items-center text-left"
        trigger={(
          <>
            <span className="mr-2 shrink-0 text-foreground-500 transition-colors duration-300 group-hover:text-primary">
              {icon}
            </span>
            <span className="truncate font-medium">{children}</span>
          </>
        )}
      >
        <div className="max-w-[200px] sm:max-w-[225px] break-words px-1 py-2 text-xs sm:text-sm">
          {content}
        </div>
      </IconPopup>
    </li>
  )
}
