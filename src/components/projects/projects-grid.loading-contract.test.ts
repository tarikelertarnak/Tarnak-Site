import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * 2026-12-07 (Boss): `/projects` yenilenince GitHub repo'ları istemciden
 * çekilirken önce "Henüz proje yok." yazısı belirip sonra kartlar geliyordu.
 *
 * Kök neden: `githubRepos` ilk render'da `null`, `allProjects = githubRepos ??
 * projects` → admin listesi boşsa `filtered.length === 0` → empty state.
 *
 * Düzeltme: GitHub yüklenirken iskelet gösterilir; empty state yalnızca
 * yükleme bitip liste gerçekten boşsa görünür. Bu test kaynak sözleşmesiyle
 * `isGithubLoading` kapısını ve skeleton renderını korur.
 */
const FILE = join(process.cwd(), 'src/components/projects/projects-grid.tsx')
const src = readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n')

describe('projects grid yükleme durumu', () => {
  it('github yüklenirken githubRepos null ve isGithubLoading türetiliyor', () => {
    expect(src).toMatch(/useState<ProjectItem\[\] \| null>\(\s*githubUsername \? null : projects,\s*\)/)
    expect(src).toMatch(/const isGithubLoading = Boolean\(githubUsername\) && githubRepos === null/)
  })

  it('empty state yükleme kapısının ARDINDA, skeleton önce geliyor', () => {
    const skeleton = src.indexOf('isGithubLoading ? (')
    const empty = src.indexOf('filtered.length === 0 ? (')
    expect(skeleton, 'skeleton kapısı yok').toBeGreaterThan(-1)
    expect(empty, 'empty state yok').toBeGreaterThan(-1)

    expect(skeleton).toBeLessThan(empty)
    expect(src.slice(skeleton, skeleton + 1000)).toContain('aria-busy="true"')
    expect(src.slice(skeleton, skeleton + 1000)).toContain('Skeleton')
  })
})
