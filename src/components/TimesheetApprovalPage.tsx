import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMsal, useIsAuthenticated } from '@azure/msal-react';
import { toast } from 'sonner';
import { Check } from 'lucide-react';
import {
    getAccessToken,
    fetchTeamBangChamCong,
    fetchOwnBangChamCong,
    approveBangChamCong,
    BangChamCong,
    QlttDuyetCong,
} from '@/services/dataverse';
import { formatDateVN } from '@/lib/dateUtils';

interface TimesheetApprovalPageProps {
    employeeId: string | null;
    /** Tháng chọn trên Header (month 0-indexed), dùng chung với các page Personal khác */
    year: number;
    month: number;
    onMonthChange: (year: number, month: number) => void;
}

const APPROVE_BTN_STYLE: React.CSSProperties = {
    display: 'inline-flex',
    padding: '0.3rem',
    borderRadius: 8,
    border: '1px solid var(--border-card)',
    background: 'transparent',
    color: 'var(--accent-primary)',
    cursor: 'pointer',
};

/** Icon link nằm trong <th>: thu nhỏ + margin âm để không đội chiều cao header so với pattern .list-view-table th */
const HEADER_LINK_STYLE: React.CSSProperties = { width: 26, height: 26, margin: '-6px auto', fontSize: '0.85rem', borderRadius: 8 };

const D365_VIEW_URL = 'https://wecare-ii.crm5.dynamics.com/main.aspx?appid=7c0ada0d-cf0d-f011-998a-6045bd1cb61e&pagetype=entitylist&etn=crdfd_bangchamcong&viewid=3b82d90c-25da-441e-bf46-bab8b328ca39&viewType=1039';

/** Chấm tròn trạng thái: xanh lá = đã duyệt, vàng = chờ duyệt */
const statusDot = (color: string): React.CSSProperties => ({
    display: 'inline-block',
    width: 12,
    height: 12,
    borderRadius: '50%',
    background: color,
    boxShadow: `0 0 6px ${color}`,
});

/** Dòng bảng công của chính mình: tách khỏi team bằng viền trên */
const OWN_ROW_STYLE: React.CSSProperties = { borderTop: '2px solid var(--border-card)' };

const fmt = (n?: number) => (n == null ? '-' : n.toFixed(2));
const isApproved = (r: BangChamCong) => r.cr1bb_qlttduyetcong === QlttDuyetCong.DaDuyet;

export const TimesheetApprovalPage: React.FC<TimesheetApprovalPageProps> = ({ employeeId, year, month, onMonthChange }) => {
    const { instance, accounts } = useMsal();
    const isAuthenticated = useIsAuthenticated();

    const [rows, setRows] = useState<BangChamCong[]>([]);
    // Bảng công của chính mình — chỉ xem để đối chiếu, không duyệt được
    const [ownRows, setOwnRows] = useState<BangChamCong[]>([]);
    const [loading, setLoading] = useState(false);
    const [filter, setFilter] = useState<'pending' | 'all'>('pending');
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [saving, setSaving] = useState(false);
    // Chỉ nhận response của request mới nhất (đổi tháng nhanh / tự lùi tháng khi mở trang -> response cũ về sau ghi đè)
    const requestIdRef = useRef(0);

    // Rule HR: ngày 1 hằng tháng xác nhận công tháng trước -> vào trang khi Header đang ở tháng hiện tại thì lùi 1 tháng
    useEffect(() => {
        const now = new Date();
        if (year === now.getFullYear() && month === now.getMonth()) {
            const prev = new Date(year, month - 1, 1);
            onMonthChange(prev.getFullYear(), prev.getMonth());
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy 1 lần khi mở trang
    }, []);

    const loadData = useCallback(async () => {
        if (!isAuthenticated || !accounts[0] || !employeeId) return;
        const requestId = ++requestIdRef.current;
        const isLatest = () => requestId === requestIdRef.current;
        setLoading(true);
        try {
            const token = await getAccessToken(instance, accounts[0]);
            const [team, own] = await Promise.all([
                fetchTeamBangChamCong(token, employeeId, year, month),
                fetchOwnBangChamCong(token, employeeId, year, month),
            ]);
            if (!isLatest()) return;
            setRows(team);
            setOwnRows(own);
        } catch (e) {
            if (!isLatest()) return;
            console.error(e);
            toast.error('Không tải được bảng chấm công.');
            setRows([]);
            setOwnRows([]);
        } finally {
            if (isLatest()) {
                setSelected(new Set());
                setLoading(false);
            }
        }
    }, [isAuthenticated, accounts, instance, employeeId, year, month]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const pending = useMemo(() => rows.filter(r => !isApproved(r)), [rows]);
    const visible = filter === 'pending' ? pending : rows;
    // Dòng của mình cũng theo tab: đã duyệt thì không hiện ở "Chưa duyệt"
    const visibleOwn = filter === 'pending' ? ownRows.filter(r => !isApproved(r)) : ownRows;

    const toggle = (id: string) => {
        setSelected(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const selectablePending = visible.filter(r => !isApproved(r));
    const allChecked = selectablePending.length > 0 && selectablePending.every(r => selected.has(r.crdfd_bangchamcongid));
    const toggleAll = () => {
        setSelected(allChecked ? new Set() : new Set(selectablePending.map(r => r.crdfd_bangchamcongid)));
    };

    const approve = async (ids: string[]) => {
        if (!accounts[0] || !employeeId || ids.length === 0) return;
        setSaving(true);
        try {
            const token = await getAccessToken(instance, accounts[0]);
            const results = await Promise.allSettled(ids.map(id => approveBangChamCong(token, id, employeeId)));
            const failed = results.filter(r => r.status === 'rejected').length;
            if (failed === 0) toast.success(`Đã xác nhận công cho ${ids.length} bạn.`);
            else toast.error(`Xác nhận lỗi ${failed}/${ids.length} phiếu.`);
            await loadData();
        } finally {
            setSaving(false);
        }
    };

    const approveSelected = () => {
        const ids = [...selected];
        if (ids.length > 1 && !window.confirm(`Xác nhận công T${month + 1}/${year} cho ${ids.length} bạn?`)) return;
        approve(ids);
    };

    return (
        <div className="list-view-container">
            <div className="list-view-header">
                <div className="list-view-toolbar">
                    <div className="sub-tabs">
                        <button className={`sub-tab ${filter === 'pending' ? 'active' : ''}`} onClick={() => setFilter('pending')}>
                            Chưa duyệt ({pending.length})
                        </button>
                        <button className={`sub-tab ${filter === 'all' ? 'active' : ''}`} onClick={() => setFilter('all')}>
                            Tất cả ({rows.length})
                        </button>
                    </div>
                </div>
                <div className="list-view-actions">
                    <button className="btn btn-primary" disabled={selected.size === 0 || saving} onClick={approveSelected}>
                        {saving ? 'Đang xác nhận...' : 'Xác nhận'}
                    </button>
                </div>
            </div>

            {!employeeId ? (
                <div className="list-view-empty-state"><p>Vui lòng đăng nhập để xem bảng chấm công.</p></div>
            ) : loading ? (
                <div className="list-view-empty-state">
                    <div className="spinner"></div>
                    <p>Đang tải dữ liệu...</p>
                </div>
            ) : (
                <div className="list-view-table-wrapper">
                    {visible.length === 0 && visibleOwn.length === 0 ? (
                        <div className="list-view-empty-state">
                            <p>{filter === 'pending' ? 'Không còn bảng công chờ xác nhận. 🎉' : 'Không có bảng chấm công nào trong tháng này.'}</p>
                        </div>
                    ) : (
                        <table className="list-view-table">
                            <thead>
                                <tr>
                                    <th style={{ width: '2.5rem' }}>
                                        <input type="checkbox" aria-label="Chọn tất cả" checked={allChecked} onChange={toggleAll} disabled={selectablePending.length === 0} />
                                    </th>
                                    <th>Nhân viên</th>
                                    <th className="text-right">Công chuẩn</th>
                                    <th className="text-right">Tổng công</th>
                                    <th className="text-right">Ngày công TT</th>
                                    <th className="text-right">Phép</th>
                                    <th className="text-right">Nghỉ KL</th>
                                    <th className="text-right">Online</th>
                                    <th className="text-right">Công cơm</th>
                                    <th className="text-right">Giờ làm</th>
                                    <th style={{ textAlign: 'center' }}>
                                        <a href={D365_VIEW_URL} target="_blank" rel="noreferrer" className="external-link-icon" style={HEADER_LINK_STYLE} title="Mở bảng chấm công trong Dynamics 365">
                                            🔗
                                        </a>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {[...visible, ...visibleOwn].map(r => {
                                    const approved = isApproved(r);
                                    const own = ownRows.includes(r);
                                    return (
                                        <tr key={r.crdfd_bangchamcongid} style={own ? OWN_ROW_STYLE : undefined}>
                                            <td>
                                                {!own && <input
                                                    type="checkbox"
                                                    aria-label={`Chọn ${r.employeeName}`}
                                                    checked={selected.has(r.crdfd_bangchamcongid)}
                                                    onChange={() => toggle(r.crdfd_bangchamcongid)}
                                                    disabled={approved}
                                                />}
                                            </td>
                                            <td>
                                                <div className="font-medium">{r.employeeName}</div>
                                                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{r.crdfd_manhanvien || '-'}</div>
                                            </td>
                                            <td className="text-right">{fmt(r.cr1bb_congchuan)}</td>
                                            <td className="text-right">
                                                {fmt(r.cr1bb_tongcongquery)}
                                                {!!r.cr1bb_congthuviec && (
                                                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }} title="Công thử việc">TV {fmt(r.cr1bb_congthuviec)}</div>
                                                )}
                                            </td>
                                            <td className="text-right">{fmt(r.crdfd_sogiocongthucte)}</td>
                                            <td className="text-right">{fmt(r.crdfd_ngayphep)}</td>
                                            <td className="text-right">{fmt(r.crdfd_songaynghikhongluong)}</td>
                                            <td className="text-right">{fmt(r.crdfd_lamonline)}</td>
                                            <td className="text-right">{fmt(r.crdfd_congcom)}</td>
                                            <td className="text-right">{fmt(r.crdfd_tongsogiolam)}</td>
                                            <td style={{ textAlign: 'center' }}>
                                                {approved ? (
                                                    <span
                                                        style={statusDot('var(--success)')}
                                                        title={`Đã duyệt${r.cr1bb_thoigianduyet ? ` · ${r.approverName ?? ''} · ${formatDateVN(r.cr1bb_thoigianduyet)}` : ''}`}
                                                    />
                                                ) : own ? (
                                                    <span style={statusDot('var(--warning)')} title="Chờ duyệt" />
                                                ) : (
                                                    <button
                                                        style={APPROVE_BTN_STYLE}
                                                        disabled={saving}
                                                        onClick={() => approve([r.crdfd_bangchamcongid])}
                                                        title="Xác nhận công"
                                                        aria-label={`Xác nhận công ${r.employeeName}`}
                                                    >
                                                        <Check size={16} />
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    )}
                </div>
            )}
        </div>
    );
};
