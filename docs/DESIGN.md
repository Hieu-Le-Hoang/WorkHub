---
type: Guideline
title: WorkHub Admin Page — Design Pattern
description: Hướng dẫn và tiêu chuẩn thiết kế UI/UX cho toàn bộ các trang trong hệ thống WorkHub
timestamp: 2026-12-30T00:00:00Z
owner: Hiếu Lê
status: active
---

# WorkHub Admin Page — Design Pattern

> Template chuẩn cho tất cả admin/management pages trong WorkHub.
> **Last Updated**: 2026-12-30

---

## Theme — Admin Pattern ✅ (2026-12-30)

> Hai theme **light** (mặc định) và **dark** (gunmetal), một accent cyan, bề mặt đặc. Màu lấy từ Admin Pattern `1798603233-17f1` (skill `admin-pattern`).
> Thay theme Titanium. Chỉ lấy **màu**; layout, font, cỡ chữ và bo góc giữ theo WorkHub.

- **Token**: hai block `[data-theme="light"]` và `[data-theme="dark"]` đầu `src/index.css`. Đây là chỗ **duy nhất** được viết hex/rgba; nơi khác dùng `var(--token)`.
- **Đổi theme**: nút `.theme-toggle` trên Header. `public/theme.js` (copy từ skill, không sửa tay) đặt `data-theme` trước khi trang vẽ và nhớ lựa chọn trong `localStorage`.
- **Đọc theme trong React**: hook `useTheme` (`src/hooks/useTheme.ts`).
- **Style dùng chung**: block **ADMIN PATTERN** cuối `src/index.css`.

### Bề mặt & chữ

| Token | Light | Dark | Dùng cho |
|---|---|---|---|
| `--bg-primary` | `#dde1e7` | `#2c3036` | Nền trang |
| `--bg-card` | `#ffffff` | `#3a3f47` | Sidebar, khung chính, card, bảng, popup |
| `--component-bg` | `#e4e8ee` | `#464c55` | Box bên trong, KPI strip, header bảng |
| `--fill-subtle` / `--fill-hover` | xám mờ | trắng mờ | Ô phụ / hover |
| `--text-primary` / `--text-secondary` / `--text-muted` | `#1f2328` / `#3d444d` / `#59616b` | `#f5f5f5` / `#d4d4d4` / `#c2c2c2` | Chữ chính / phụ / label |
| `--accent-primary` | `#0b677f` | `#22d3ee` | Chỗ đang chọn, bấm được |
| `--on-accent` | `#ffffff` | `#2c3036` | Chữ trên nền accent |

### Quy tắc màu

- **Chữ và icon dùng token khác nhau**: icon, viền, chấm dùng `--success` / `--warning` / `--danger`; chữ dùng `--success-text` / `--warning-text` / `--danger-text`. Tím và xanh dương: icon `--icon-purple` / `--icon-blue`, chữ thêm đuôi `-text`. Chữ phải đạt 4.5:1 ở cả hai theme.
- **Nền mờ theo màu**: `color-mix(in srgb, var(--success) 10%, transparent)`, không viết rgba.
- **Glow chỉ có ở dark**: nhân độ đậm với `--glow` (light `0%`, dark `100%`), vd `color-mix(in srgb, var(--success) calc(var(--glow) * 0.25), transparent)`.
- **Không** gradient nền, blur, vệt sáng trôi hay nhấp nháy.

### Viền + đổ bóng card/panel

- **Áp tự động** qua rule "PRIORITY FIX #1" trong `index.css`: mọi class chứa chữ `card` + các panel `.calendar`, `.work-summary`, `.list-view-table-wrapper`, `.billing-section`.
- Panel/section mới cần viền + bóng → thêm selector vào rule đó, hoặc tự dùng `border: 1px solid var(--border-card); box-shadow: var(--shadow-raised);`.
- Hover card: nhấc `translateY(-2px)`, viền `--border-control`, bóng `--shadow-hover`. Popup dùng `--shadow`.

### Bo góc

| Cấp | Token | Giá trị | Áp cho |
|---|---|---|---|
| Card | `--radius-card` | `16px` | `.billing-stat-card`, `.qa-card`, `.stat-strip`, `.billing-section`, card nhỏ |
| Panel / khung lớn | `--radius-full` | `20px` | `.calendar`, `.work-summary`, `.table-wrapper`, `.list-view-table-wrapper`, `.sidebar`, `.main-layout` |
| Button / input | — | `10px` | Nút, ô search, tab |

Card/panel luôn dùng token, không hardcode.

### Panel phụ bên trong page (vd tree bên trái Reports)

Nền `--bg-card`, chữ item `--text-secondary`, group header `--text-muted`, hover `--text-primary`, active = cyan accent.

### ⚠️ Gotcha — rule global `[class*="card"]`

Rule này match **mọi class có chữ "card"**, kể cả phần tử con → từng cụm chữ bị đóng khung + bóng tối.

- Phần tử con đặt tên dạng `xxx-card-yyy` / `card-yyy` (vd `stat-card-header`, `card-value`) — rule đã loại trừ `[class*="card-"]`.
- Card cần tự quản lý viền/bóng (vd hover riêng) → thêm `:not(.ten-card)` vào rule (như `.qa-card`).
- Component KHÔNG phải card thì đừng đặt tên chứa "card" (vd KPI strip dùng `.stat-strip`).
- Class Tailwind kiểu `border-[var(--border-card)]` cũng dính rule này → dùng `var(--border)` cho phần tử không phải card.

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
            <Workflow size={16} style={{ color: 'var(--icon-purple)' }} />
        </div>
        <span className="billing-stat-value">272</span>
        <span className="billing-stat-sub">Total in environment</span>  {/* optional */}
    </div>
</div>
```

- Label trên (uppercase, nhỏ, muted) · icon Lucide 16px góc phải, tô màu theo ý nghĩa · số lớn bên dưới · sub-text tuỳ chọn.
- KHÔNG tự chế card riêng bằng Tailwind (thanh màu trên đầu, blob glow…) — Automate Flow đã chuyển về pattern này 2026-10-20.
- Colors icon: `--icon-purple`, `--success`, `--icon-blue`, `--warning`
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

- Active tab: viền + nền mờ cyan accent
- Right actions area: `[< 1/5 >]` `[🔍 Filter]` `[↻]`
- Pagination compact: chỉ icon chevron + page/total

## Data Table

- Header nền `--component-bg`, chữ `--text-muted`
- Hover: nền `--fill-subtle` + vạch cyan bên trái
- Status badges: colored pills (green success, amber warning, red error)
- Date format: `vi-VN` locale
- No row borders — clean separator via alternating opacity

## Portal Cards (tab cuối)

- 3-column grid
- Each card: Icon + Title + Description + External link arrow
- Viền `--border-card`, hover theo card chung

---

## CSS Tokens Reference

> Màu nền/chữ/viền/bóng: xem **Theme** ở đầu file (nguồn đúng duy nhất).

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
| `.billing-section` | Content section wrapper (nền `--bg-card`) |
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
Light theme: #dde1e7 page background, solid white cards with a thin neutral border and soft shadow.

Layout:
- Top: [N] stat cards in horizontal row — [Card1] ([color] icon), [Card2]...
  Each card: label on top, large number below, colored icon badge top-right.
- Tab bar with [N] tabs — [Tab1], [Tab2], ..., Portals.
  Active tab dark cyan highlight. Right side: compact < 1/5 > pagination, search input, refresh button.
- Data table: solid rows, subtle hover fill, 50 rows scrollable.
  Status badges as colored pills (green/amber/red).
- Portals tab: [N] link cards in grid with icon, title, description, external arrow.

Tokens: Inter 13px, accent #0b677f, border rgba(31,35,40,0.2),
radius 12px cards / 8px buttons.
No device frames. Desktop layout. No sidebar.
```
