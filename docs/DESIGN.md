---
type: Guideline
title: WorkHub Admin Page — Design Pattern
description: Hướng dẫn và tiêu chuẩn thiết kế UI/UX cho toàn bộ các trang trong hệ thống WorkHub
timestamp: 2026-10-20T00:00:00Z
owner: Hiếu Lê
status: active
---

# WorkHub Admin Page — Design Pattern

> Template chuẩn cho tất cả admin/management pages trong WorkHub.
> **Last Updated**: 2026-12-07

---

## Theme đang bật — Titanium ✅ (2026-12-07)

> Xám kim loại + kính mờ, ánh bạc. Là **lớp override** nằm trên theme Dark Glassmorphism bên dưới, không sửa token gốc.

- **Bật/tắt**: attribute `data-theme="titanium"` trên `<html>` (`index.html`). Bỏ attribute → app quay về theme teal-tím (Dark Glassmorphism).
- **Code**: block **TITANIUM THEME** cuối `src/index.css`, mọi selector bắt đầu bằng `[data-theme="titanium"]`.
- **Backup**: git tag `theme/teal-violet-backup` = commit cuối cùng trước khi thêm Titanium.

| Thành phần | Style |
|---|---|
| Bề mặt card / lịch / ô ngày | `--bg-card` `.045`, `--component-bg` `.035`, `--item-bg` `.03` (trắng α) — giữ thấp vì các lớp chồng nhau cộng dồn độ sáng |
| Nền `.app` | `linear-gradient(145deg, #2f3236, #26282b, #1f2124)` + vân kim loại chải mờ + ánh bạc góc trên trái |
| Orb `.app::after` | 4 vệt sáng bạc/trắng α `.06–.09`, trôi 30s, tắt khi `prefers-reduced-motion` |
| Sidebar / main-layout | Kính gradient `rgba(255,255,255,.05 → .02)`, viền `.1`, mép trên sáng `.14`, mép dưới tối |
| Blur | `--glass-blur: 12px` cho panel lớn, `5px` cho `.stat-strip` / `.qa-card` |
| Accent | `--accent-primary: #d1d5db` (bạc), `--accent-secondary: #f3f4f6` |
| Logo `.sidebar-logo` | Chữ gradient bạc `#fff → #c9ced5 → #8e959e` |
| Nav active | Pill bạc `rgba(255,255,255,.16 → .07)`, vạch trái gradient bạc, không glow |
| Nút icon + chữ (`button:has(> svg + span)`) | Kính bạc mờ `rgba(255,255,255,.13 → .05)`, viền `.16`, chữ sáng. Không dùng nền bạc đặc vì rule global này bắt cả nút thường (nhóm report, tab…). `.nav-item` được loại ra, giữ kiểu menu |
| Input focus | Viền + ring bạc `rgba(229,231,235,…)` |
| Icon tile / stat | Giữ màu riêng (purple, blue, red…), nổi trên nền xám |
| Lịch nghỉ / lễ | Viền trái giữ xanh `#38bdf8` (khớp legend + badge), không theo accent bạc |

Còn khoảng 50 chỗ hardcode cyan `rgba(34,211,238,…)` rải rác trong `index.css` chưa override → có thể lộ màu xanh ở vài trang phụ.

---

## Surface Style — Dark Glassmorphism (theme gốc, tắt khi bật Titanium) (2026-12-02)

> Kính mờ (frosted glass) trên nền **aurora gradient** navy → teal. Thay Gunmetal `#2c3036`/`#3a3f47` (2026-10-28) vì bề mặt xám đặc nhìn phẳng, đơn điệu.
> Mọi màu nền/chữ lấy từ token trong `:root` (`src/index.css`) — **không hardcode** hex/rgba cho bề mặt. Bề mặt = trắng trong suốt (`rgba(255,255,255,α)`), KHÔNG dùng màu đặc — kính cần nhìn xuyên được xuống nền gradient.

### Nền (aurora gradient)

`.app` = nền base `linear-gradient(135deg, #0b1f36, #0c2a3d, #0a1830)` + 4 vệt sáng `radial-gradient` ở 4 góc (teal, blue, indigo, cyan). Lớp `.app::after` là orb trôi chậm (30s). Lưới cyberpunk `.app::before` đã tắt.

### Bề mặt & chữ

| Token | Giá trị | Dùng cho |
|---|---|---|
| `--bg-primary` | `#0a1628` | Nền fallback (page) |
| `--sidebar-bg` | `rgba(255,255,255,.06)` | Sidebar |
| `--main-layout-bg` | `rgba(255,255,255,.035)` | Khung chính |
| `--bg-card` / `--component-bg` | `rgba(255,255,255,.07)` | Card, box bên trong |
| `--item-bg` / `--bg-header` | `.05` / `.06` | Item, header |
| `--bg-hover` | `rgba(255,255,255,.12)` | Hover |
| `--bg-secondary` | `rgba(255,255,255,.04)` | Lớp mờ |
| `--bg-input` | `rgba(6,14,28,.45)` | Input / search — kính **tối** để chữ nhập nổi |
| `--text-primary` | `#f1f6fb` | Chữ chính |
| `--text-secondary` | `#d3dee8` | Chữ phụ, menu sidebar |
| `--text-muted` | `#a9bccc` | Chữ mờ, label, group header |
| `--border` / `--border-cell` | `rgba(255,255,255,.1)` / `.08` | Viền trung tính (divider, ô lưới) |
| `--accent-primary` | `#22d3ee` (cyan) | Accent — giữ nguyên |

`--glass-opacity: 1` (độ trong đã nằm sẵn trong alpha của token), `--glass-blur: 22px`. Sidebar / main-layout / header thêm `saturate(140%)` cho màu nền xuyên qua tươi hơn.

### Viền + đổ bóng card/panel

| Token | Giá trị |
|---|---|
| `--border-card` | `rgba(255,255,255,0.14)` — viền trắng mảnh |
| `--shadow-raised` | `0 8px 24px rgba(0,0,0,.22), inset 0 1px 0 rgba(255,255,255,.14)` — highlight mép trên = "cạnh kính" |

- **Áp tự động** qua rule "PRIORITY FIX #1" cuối `index.css`: mọi class chứa chữ `card` + các panel `.calendar`, `.work-summary`, `.table-wrapper`, `.list-view-table-wrapper`, `.billing-section`.
- Panel/section mới cần viền + bóng → thêm selector vào rule đó, hoặc tự dùng `border: 1px solid var(--border-card); box-shadow: var(--shadow-raised);`.
- Hover card (block **GLASS THEME** cuối `index.css`): nhấc `translateY(-2px)`, viền `rgba(255,255,255,.24)`, bóng `0 14px 32px rgba(0,0,0,.3)`.

### Điểm nhấn (block GLASS THEME cuối `index.css`)

| Thành phần | Style |
|---|---|
| CTA button | Gradient `#0891b2 → #2563eb`, chữ trắng, bóng xanh mềm — không dùng chữ tối trên cyan |
| Nav active (sidebar) | Pill kính gradient cyan→blue `.22`, chữ trắng, không glow |
| Section title | Chữ trắng `.72`, không `text-shadow`; thanh trái gradient `#5eead4 → #3b82f6` |
| Input focus | Viền `rgba(94,234,212,.55)` + ring `3px rgba(94,234,212,.15)` |
| Đã bỏ | Neon glow, góc "circuit" nhấp nháy, lưới nền |

### Bo góc

| Cấp | Token | Giá trị | Áp cho |
|---|---|---|---|
| Card | `--radius-card` | `16px` | `.billing-stat-card`, `.qa-card`, `.stat-strip`, `.billing-section`, card nhỏ |
| Panel / khung lớn | `--radius-full` | `20px` | `.calendar`, `.work-summary`, `.table-wrapper`, `.list-view-table-wrapper`, `.sidebar`, `.main-layout` |
| Button / input | — | `10px` | Nút, ô search, tab |

Card/panel luôn dùng token, không hardcode.

### ⚠️ Lưu ý khi dùng kính

- **Popup / modal / dropdown**: dùng nền đặc `--bg-primary`, không dùng kính (`--glass`, `--bg-card`, `backdrop-filter`) — nền trong suốt làm chữ bị lẫn với nội dung bên dưới.
- **Hiệu năng**: `backdrop-filter` tốn GPU — không lồng quá nhiều lớp blur trong danh sách dài (bảng ảo, list hàng trăm item).

### Panel phụ bên trong page (vd tree bên trái Reports)

Nền `var(--sidebar-glass)`, chữ item `--text-secondary`, group header `--text-muted`, hover `--text-primary`, active = cyan accent. Không dùng nền navy `rgba(5,12,26,…)`.

### ⚠️ Gotcha — rule global `[class*="card"]`

Rule này match **mọi class có chữ "card"**, kể cả phần tử con → từng cụm chữ bị đóng khung + bóng tối.

- Phần tử con đặt tên dạng `xxx-card-yyy` / `card-yyy` (vd `stat-card-header`, `card-value`) — rule đã loại trừ `[class*="card-"]`.
- Card cần tự quản lý viền/bóng (vd hover riêng) → thêm `:not(.ten-card)` vào rule (như `.qa-card`).
- Component KHÔNG phải card thì đừng đặt tên chứa "card" (vd KPI strip dùng `.stat-strip`).

### Trạng thái — tối đa 3 màu

| Nhóm | Màu | Gộp |
|---|---|---|
| Ổn / Đủ công | xanh lá `--success` | normal |
| Cần xử lý | amber `--warning` | thiếu giờ, cảnh báo, đi trễ, thiếu dữ liệu |
| Nghỉ hợp lệ | cyan `--accent-primary` | nghỉ phép, ngày lễ |

Chi tiết trong nhóm phân biệt bằng **badge chữ / tooltip**, không thêm màu mới. Ngày không làm việc (CN, tương lai) = xám nền, không đưa vào legend.

---

## Layout Structure (top → bottom)

```
┌─────────────────────────────────────────────────┐
│  [Stat Card 1]  [Stat Card 2]  [Stat Card 3]   │  ← 3-4 cards, horizontal row
├─────────────────────────────────────────────────┤
│  [Tab1] [Tab2] [Tab3] [Portals]    < 1/5 > 🔍 ↻│  ← Tabs left, pagination + search + refresh right
├─────────────────────────────────────────────────┤
│  Data Table (scrollable, ~50 rows)              │  ← Compact rows, status badges
│  ...                                            │
└─────────────────────────────────────────────────┘
```

## Key UX Rules

| Rule | Detail |
|------|--------|
| **Rows per page** | 20 (scrollable), tăng lên nếu cần |
| **Pagination vị trí** | **Top-right**, cạnh Search + Refresh — KHÔNG để dưới bảng |
| **Lazy tab loading** | Chỉ fetch data khi click tab, cache loaded state |
| **Tab cuối = Portals** | External links gom vào tab riêng, không để dưới cùng |
| **Search/Pagination** | Chỉ hiện ở data tabs (ẩn ở Portals/static tabs) |
| **Compact margins** | Minimal spacing giữa sections |

---

## Font & Typography Scale ✅

> **Quan trọng**: Dùng CSS classes có sẵn — không hardcode inline fontSize.

| Level | CSS Class / Token | Giá trị | Dùng cho |
|---|---|---|---|
| Label muted | `.billing-stat-label` | `0.65rem` | Stat card labels, section labels |
| Body small | `.billing-table-type` | `0.72rem` | Table secondary info, badges |
| Body | `.billing-section h3` | `0.85rem` | Section headings |
| Stat value | `.billing-stat-value` | `1.1rem` | Số liệu thống kê |
| Card heading | `.management-card h3` | `var(--heading-font-size)` = 20px | Portal card titles |
| Font body | `Inter` | — | Tất cả text |
| Font heading | `Lexend` | — | Chỉ dùng qua CSS class `.management-card h3` |

### ❌ Không được làm
```tsx
// ❌ WRONG — hardcode pixel hoặc inline rem lẻ
<span style={{ fontSize: '11px' }}>...</span>
<span style={{ fontSize: '0.62rem' }}>...</span>

// ✅ ĐÚNG — dùng CSS class hoặc var()
<span className="billing-stat-label">...</span>
<span style={{ fontSize: '0.75rem' }}>...</span>  // chỉ khi không có class phù hợp
```

### Unit chuẩn
- **rem** — luôn dùng rem, không dùng px (trừ nội dung monospace/code trong detail sidebar)
- **Scale cho phép**: `0.65rem`, `0.72rem`, `0.75rem`, `0.85rem`, `1rem`, `1.1rem`, `1.5rem`

---

## Data Loading Pattern (useApiData) ✅

> **Bắt buộc**: Tất cả pages phải dùng `useApiData` hook, không tự quản lý useState fetch.

```tsx
import { useApiData } from '@/hooks/useApiData';

const { data, loading, error, refresh: loadData } = useApiData<MyType | null>({
    key: 'unique_cache_key',          // snake_case, unique per page/tab
    fetcher: async () => {
        const token = await acquireToken(instance, accounts[0], scopes);
        return await fetchMyData(token);
    },
    enabled: isAuthenticated && accounts.length > 0,
    initialData: null,
    ttl: 600000,                       // 10 phút (default, optional)
});
```

### Destructuring conventions
```tsx
// ✅ Chuẩn — alias refresh thành loadData
const { data, loading, error, refresh: loadData } = useApiData<T>({ ... });

// ✅ Khi cần setData (optimistic update / filter client-side)
const { data: apiData, loading, error, refresh: loadData, setData } = useApiData({ ... });

// ✅ Multiple data sources trong cùng page
const { data: paData,     loading: paLoading,     refresh: loadPA }     = useApiData({ key: 'pa_flows', ... });
const { data: fabricData, loading: fabricLoading, refresh: loadFabric } = useApiData({ key: 'fabric',   ... });
```

### Cache key naming
| Pattern | Ví dụ |
|---|---|
| `{resource}_{userId}` | `license_summary_abc123` |
| `{resource}` (global) | `billing_dashboard`, `health_status` |
| `{resource}_{tab}` | `logs_signin`, `logs_audit` |

### Loading states
```tsx
// ✅ Skeleton/loading placeholder — giữ layout ổn định
{loading && !data && (
    <div className="billing-loading">
        <div className="spinner" />
        <p>Đang tải...</p>
    </div>
)}

// ✅ Refresh indicator (có data rồi, đang refresh ngầm)
{refreshing && <span className="text-muted">↻ Đang cập nhật...</span>}
```

---

## Stat Cards ✅ (chuẩn cho mọi admin page — mẫu: Dataflow, Canvas App)

```tsx
<div className="billing-stats">
    <div className="billing-stat-card">
        <div className="billing-stat-header">
            <span className="billing-stat-label">Total Dataflows</span>
            <Workflow size={16} style={{ color: '#a78bfa' }} />
        </div>
        <span className="billing-stat-value">272</span>
        <span className="billing-stat-sub">Total in environment</span>  {/* optional */}
    </div>
</div>
```

- Label trên (uppercase, nhỏ, muted) · icon Lucide 16px góc phải, tô màu theo ý nghĩa · số lớn bên dưới · sub-text tuỳ chọn.
- KHÔNG tự chế card riêng bằng Tailwind (thanh màu trên đầu, blob glow…) — Automate Flow đã chuyển về pattern này 2026-10-20.
- Colors icon: Purple `#8b5cf6`, Green `#10b981`, Blue `#3b82f6`, Amber `#f59e0b`
- Ngoại lệ duy nhất: **Dashboard** dùng KPI Strip (bên dưới).

### KPI Strip (Dashboard)

Thay cho 4 stat card rời khi card to mà ít nội dung: 4 chỉ số trong **1 thanh**, ngăn bằng divider dọc.

```tsx
<div className="stat-strip">
    <div className="stat-strip-item">
        <div className="stat-icon stat-icon--green"><Shield size={20} /></div>
        <div className="stat-strip-info">
            <span className="stat-value">6</span>
            <span className="stat-label">Active Tools</span>
        </div>
    </div>
    {/* ... */}
</div>
```

- Icon trái, số + label xếp chồng bên phải; viền `--border-card` + `--shadow-raised`.
- Responsive: 4 cột → 2×2 (≤1024px) → 1 cột (≤600px).

## Tab Bar

- Active tab: violet border-bottom + background highlight
- Right actions area: `[< 1/5 >]` `[🔍 Filter]` `[↻]`
- Pagination compact: chỉ icon chevron + page/total

## Data Table

- Semi-transparent rows on dark background
- Hover: subtle violet glow `rgba(167,139,250,0.05)`
- Status badges: colored pills (green success, amber warning, red error)
- Date format: `vi-VN` locale
- No row borders — clean separator via alternating opacity

## Portal Cards (tab cuối)

- 3-column grid
- Each card: Icon + Title + Description + External link arrow
- Glassmorphism border + hover glow

---

## CSS Tokens Reference

> Màu nền/chữ/viền/bóng: xem **Surface Style** ở đầu file (nguồn đúng duy nhất).

| Token | Value |
|-------|-------|
| Font body | Inter |
| Font heading | Lexend |
| Base font size | 16px |
| Card radius | 12px (`--radius-card`) |
| Button radius | 8px |

## CSS Classes (existing)

| Class | Usage |
|-------|-------|
| `.health-page` | **Page wrapper** (root container — bắt buộc) |
| `.billing-stats` | Stat cards container (grid auto-fit) |
| `.billing-stat-card` | Individual stat card |
| `.billing-stat-label` | Stat card label — `0.65rem` muted |
| `.billing-stat-value` | Stat card value — `1.1rem` bold |
| `.billing-stat-sub` | Stat card sub-value — `0.78rem` accent |
| `.billing-section` | Content section wrapper (glassmorphism) |
| `.billing-section-header` | Section title + actions row |
| `.billing-charts-row` | 2-col chart layout (2fr 1fr, responsive) |
| `.billing-table-wrapper` | Table scroll wrapper |
| `.billing-table` | Data table |
| `.billing-table-name` | Primary cell — bold, truncate |
| `.billing-table-type` | Secondary cell — `0.72rem` muted |
| `.billing-table-cost` | Cost cell — accent color, bold |
| `.billing-table-share` | Progress bar cell |
| `.billing-share-bar` / `.billing-share-fill` | Progress bar |
| `.billing-refresh-btn` | Icon refresh button (28px) |
| `.billing-error` | Error banner |
| `.billing-loading` | Loading state (centered) |
| `.logs-tabs` / `.logs-tab` | Tab bar |
| `.logs-tab.active` | Active tab state |
| `.reports-header` | Tab bar + actions row |
| `.reports-header-actions` | Right-side controls container |
| `.reports-search` / `.reports-search-input` | Search input |
| `.pagination-bar` | Inline pagination (`< 1/5 >`) |
| `.management-grid` | Portal link cards grid |
| `.management-card` | Portal link card |
| `.management-card-icon` | Icon container (60px) |
| `.management-card-content` | Text content wrapper |
| `.management-card-arrow-container` | External link arrow |
| `.license-status-badge` | Colored status pill |
| `.detail-sidebar-overlay` | Dark backdrop |
| `.detail-sidebar` | Fixed right panel (420px) |
| `.detail-sidebar-header` | Title + close |
| `.detail-sidebar-body` | Scrollable content |
| `.detail-section` / `.detail-section-title` | Section grouping |
| `.detail-meta-grid` / `.detail-meta-item` | 2-col metadata grid |

---

## Row Detail Pattern: Right Sidebar

Click bất kỳ row nào → slide-in panel từ phải, hiển thị full metadata + related data.

| Element | Detail |
|---------|--------|
| **Trigger** | Click row (`cursor: pointer`, highlight on hover) |
| **Panel width** | 420px, slide-in animation 0.2s |
| **Overlay** | Dark overlay, click to close |
| **Header** | Title + X close button |
| **Body** | Scrollable, 3 sections: Metadata Grid → Related Items → Users |
| **Lazy fetch** | Detail data fetched on click, loading spinner in panel |

---

## Implementation Checklist (new page)

1. Root container: `<div className="health-page">`
2. Stats: `<div className="billing-stats">` → `<div className="billing-stat-card">`
3. Data: `useApiData` hook — **không dùng useState tự quản lý**
4. Font: CSS classes — **không inline `fontSize` bằng px**
5. Tabs: `.logs-tabs` + `.logs-tab` + `.logs-tab.active`
6. Table: `.billing-table-wrapper` + `.billing-table`
7. Portals: `.management-grid` + `.management-card` (tab cuối)
8. Add route in `src/routes/index.ts`

---

## Stitch Prompt Template

```
Admin dashboard page called '[PAGE_NAME]' for [PURPOSE].
Dark theme with glassmorphism panels (#09090b background, frosted glass cards with blur).

Layout:
- Top: [N] stat cards in horizontal row — [Card1] ([color] icon), [Card2]...
  Each card: label on top, large number below, colored icon badge top-right.
- Tab bar with [N] tabs — [Tab1], [Tab2], ..., Portals.
  Active tab violet highlight. Right side: compact < 1/5 > pagination, search input, refresh button.
- Data table: semi-transparent rows, hover glow, 50 rows scrollable.
  Status badges as colored pills (green/amber/red).
- Portals tab: [N] link cards in grid with icon, title, description, external arrow.

Tokens: Inter 13px, violet #a78bfa, border rgba(255,255,255,0.08),
radius 12px cards / 8px buttons, hover glow violet 0.15 opacity.
No device frames. Desktop layout. No sidebar.
```
