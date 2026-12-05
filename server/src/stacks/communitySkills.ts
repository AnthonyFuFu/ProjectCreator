import { ValidationError } from '../core/validation';
import { CommunitySkillOption } from '../types';

/**
 * Optional third-party Agent Skills the user can add to a generated project.
 *
 * ProjectCreator never downloads them. The generated project gets
 * scripts/skills/install-community-skills.{sh,ps1}, which the user runs after
 * reviewing docs/community-skills.md; the script fetches each skill folder
 * from its repository at the pinned commit into .agents/skills/<id>/.
 *
 * Every entry was checked on 2026-12-05 at the pinned commit: MIT licence,
 * SKILL.md present, no instructions to install software globally, read
 * credentials or send data elsewhere; bundled scripts only call local tools
 * (ffmpeg, Chrome) or, where noted in `warning`, a paid service with the
 * user's own API key. Re-review before bumping a commit.
 *
 * Origin: candidates from a community list of 30 UI / 3D skills; only the 7
 * repositories that actually exist were considered.
 */
interface CommunitySkillSource extends CommunitySkillOption {
  /** git URL of the repository. */
  gitUrl: string;
  /** Full commit SHA the skill is pinned to. */
  commit: string;
  /** Folder of the skill inside the repository (contains SKILL.md). */
  path: string;
}

const JAKUB = {
  repo: 'jakubkrehel/skills',
  gitUrl: 'https://github.com/jakubkrehel/skills.git',
  commit: '672ae44ace6aaed65b86cbb1e2fd6fbea0e79578',
  license: 'MIT',
};
const EMIL = {
  repo: 'emilkowalski/skills',
  gitUrl: 'https://github.com/emilkowalski/skills.git',
  commit: 'f2a50de0df80919bea4a498af1c7d2b38bce5ebf',
  license: 'MIT',
};

const UI = 'UI 設計與檢查';
const MOTION = '動畫與細節打磨';
const SYSTEM = '設計系統';
const SCROLL = '捲動式 3D 著陸頁';

const SOURCES: CommunitySkillSource[] = [
  // ---- jakubkrehel/skills ------------------------------------------------
  { ...JAKUB, id: 'better-interface', group: UI, path: 'skills/better-interface', label: 'better-interface',
    description: '從無障礙、版面、文案、字體、色彩、細節與動態全面檢查畫面，產出一份排序過的改善報告' },
  { ...JAKUB, id: 'interface-review', group: UI, path: 'skills/interface-review', label: 'interface-review',
    description: '審查分支、PR 或未提交的變更，找出新引入或退步的介面問題' },
  { ...JAKUB, id: 'better-accessibility', group: UI, path: 'skills/better-accessibility', label: 'better-accessibility',
    description: '依 WCAG 2.2 檢查並修正鍵盤與焦點、ARIA、表單、螢幕報讀與縮放' },
  { ...JAKUB, id: 'better-layout', group: UI, path: 'skills/better-layout', label: 'better-layout',
    description: '調整群組、對齊、閱讀順序與響應式結構，讓版面在縮放與翻譯後仍成立' },
  { ...JAKUB, id: 'better-typography', group: UI, path: 'skills/better-typography', label: 'better-typography',
    description: '設定與檢查字級、間距、斷行、截斷與標點等文字呈現' },
  { ...JAKUB, id: 'better-colors', group: UI, path: 'skills/better-colors', label: 'better-colors',
    description: '建立與檢查色彩系統：產生色盤、命名語意 token、量測對比' },
  { ...JAKUB, id: 'better-ui', group: UI, path: 'skills/better-ui', label: 'better-ui',
    description: '以精確數值打磨圓角、光學對齊、陰影與圖示狀態' },
  { ...JAKUB, id: 'better-writing', group: UI, path: 'skills/better-writing', label: 'better-writing',
    description: '撰寫與檢查介面文案（標籤、錯誤訊息、空狀態、確認對話框）' },
  { ...JAKUB, id: 'better-motion', group: MOTION, path: 'skills/better-motion', label: 'better-motion',
    description: '決定哪些地方該有動畫並實作，提供時長、緩動、縮放與位移的具體數值' },

  // ---- emilkowalski/skills -----------------------------------------------
  { ...EMIL, id: 'emil-design-eng', group: MOTION, path: 'skills/emil-design-eng', label: 'emil-design-eng',
    description: 'Emil Kowalski 的設計工程原則：UI 打磨、元件設計與動畫決策', dependsOn: ['choreograph'] },
  { ...EMIL, id: 'animate', group: MOTION, path: 'skills/animate', label: 'animate',
    description: '從零打造一個動畫，依正確順序決定是否該動、目的、手法與數值', dependsOn: ['choreograph', 'pick-ui-library'] },
  { ...EMIL, id: 'review-animations', group: MOTION, path: 'skills/review-animations', label: 'review-animations',
    description: '以高標準審查動畫與動態程式碼', dependsOn: ['choreograph'] },
  { ...EMIL, id: 'animation-performance', group: MOTION, path: 'skills/animation-performance', label: 'animation-performance',
    description: '讓網頁動畫維持在影格預算內（只動合成屬性、避開主執行緒壅塞）' },
  { ...EMIL, id: 'fix-layout-shift', group: MOTION, path: 'skills/fix-layout-shift', label: 'fix-layout-shift',
    description: '找出並修正版面位移（字型、圖片、資料載入時的跳動）',
    requirements: '量測腳本需要 Node.js 與 Chrome；錄製前後對照影片需要 ffmpeg' },
  { ...EMIL, id: 'break-ui', group: UI, path: 'skills/break-ui', label: 'break-ui',
    description: '用最糟情況的資料（超長名稱、空值、極大數量…）壓力測試元件' },
  { ...EMIL, id: 'choreograph', group: MOTION, path: 'skills/choreograph', label: 'choreograph',
    description: '協調多個同時動作的元素（順序、重疊與靜止），讓一組動畫看起來是同一個動作' },
  { ...EMIL, id: 'pick-ui-library', group: UI, path: 'skills/pick-ui-library', label: 'pick-ui-library',
    description: '從精選清單挑選前端函式庫（基礎元件、toast、抽屜、圖表、拖放…）' },

  // ---- nextlevelbuilder/ui-ux-pro-max-skill ------------------------------
  { id: 'ui-ux-pro-max', group: SYSTEM, label: 'ui-ux-pro-max', license: 'MIT',
    repo: 'nextlevelbuilder/ui-ux-pro-max-skill', gitUrl: 'https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git',
    commit: '6bebbb93e759b849b259e86804f1b281aacd3ddc', path: '.claude/skills/ui-ux-pro-max',
    description: 'UI/UX 設計知識庫（風格、配色、字體組合、圖表與 UX 準則），附本機搜尋腳本',
    requirements: '搜尋腳本需要 Python 3（只讀取 Skill 內附的資料，不連網）' },

  // ---- Scroll-driven landing pages ----------------------------------------
  { id: 'scroll-world', group: SCROLL, label: 'scroll-world', license: 'MIT',
    repo: 'oso95/scroll-world', gitUrl: 'https://github.com/oso95/scroll-world.git',
    commit: '71cc36d3bb150248ae36a2c552f9cbf88802a79c', path: 'skills/scroll-world',
    description: '打造「捲動時鏡頭飛越整個世界」的連續 3D 著陸頁',
    warning: '場景與鏡頭影片由 Higgsfield／Monid 等付費 AI 服務產生（需自備帳號與點數，按次計費）' },
  { id: 'scroll-craft', group: SCROLL, label: 'scroll-craft', license: 'MIT',
    repo: 'nateherkai/scroll-craft', gitUrl: 'https://github.com/nateherkai/scroll-craft.git',
    commit: '75d81f74e83692add18cd7a8a8e078b8a887a579', path: 'plugins/nateherk-design/skills/scroll-craft',
    description: '高品質捲動式著陸頁：規劃頁面節奏、分層主視覺，並以截圖驗證桌機／手機／減少動態狀態',
    requirements: '需要 Node.js、ffmpeg、Playwright 與 Chrome',
    warning: '可選用 kie.ai 付費服務產生照片級素材（需自備 KIE_AI_API_KEY）；使用自備素材則不需要' },
  { id: 'build-threejs-scroll-worlds', group: SCROLL, label: 'build-threejs-scroll-worlds', license: 'MIT',
    repo: 'MengTo/Skills', gitUrl: 'https://github.com/MengTo/Skills.git',
    commit: '13697709d1990dc8f2fee9d743fb3faf70b2beea', path: 'agent-skills/web-design/build-threejs-scroll-worlds',
    description: '以 Three.js 打造由捲動控制的持續 3D 世界（鏡頭、光線、材質隨章節演變）' },
];

const BY_ID = new Map(SOURCES.map((s) => [s.id, s]));

/** Public catalog entries (no git internals). */
export function listCommunitySkills(): CommunitySkillOption[] {
  return SOURCES.map(({ gitUrl: _g, commit: _c, path: _p, ...option }) => option);
}

export function assertValidCommunitySkills(ids: unknown): void {
  if (ids === undefined) return;
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== 'string')) {
    throw new ValidationError('社群 Skills 清單格式不正確。');
  }
  if (new Set(ids).size !== ids.length) {
    throw new ValidationError('社群 Skills 清單不可重複。');
  }
  const unknown = ids.filter((id) => !BY_ID.has(id));
  if (unknown.length) {
    throw new ValidationError(`未知的社群 Skill：${unknown.join(', ')}`);
  }
}

/**
 * Selected skills plus the skills they link to (e.g. animate → choreograph),
 * in catalog order.
 */
export function resolveCommunitySkills(ids: string[] = []): CommunitySkillSource[] {
  const wanted = new Set<string>();
  const add = (id: string) => {
    if (wanted.has(id)) return;
    wanted.add(id);
    for (const dep of BY_ID.get(id)?.dependsOn ?? []) add(dep);
  };
  ids.forEach(add);
  return SOURCES.filter((s) => wanted.has(s.id));
}
