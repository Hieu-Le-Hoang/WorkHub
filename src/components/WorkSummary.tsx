import React, { useMemo, useState } from 'react';
import { MonthSummary, DayRecord } from '@/types/types';
import { getAttendanceAlerts, getStandardHours, AttendanceAlert } from '@/utils/workUtils';

interface WorkSummaryProps {
    summary: MonthSummary;
    year: number;
    month: number;
    records: DayRecord[];
    onRefresh?: () => void;
}

const ALERT_CONFIG: Record<string, { color: string; bg: string; border: string; icon: string }> = {
    missing: {
        icon: '🚫',
        color: 'var(--warning-text)',
        bg: 'color-mix(in srgb, var(--warning) 8%, transparent)',
        border: 'color-mix(in srgb, var(--warning) 30%, transparent)',
    },
    'no-checkin': {
        icon: '⏱️',
        color: 'var(--danger-text)',
        bg: 'color-mix(in srgb, var(--danger) 8%, transparent)',
        border: 'color-mix(in srgb, var(--danger) 30%, transparent)',
    },
    insufficient: {
        icon: '⚠️',
        color: 'var(--warning-text)',
        bg: 'color-mix(in srgb, var(--warning) 8%, transparent)',
        border: 'color-mix(in srgb, var(--warning) 30%, transparent)',
    },
};

const LEVEL_LABEL: Record<string, string> = {
    missing: 'Thiếu dữ liệu',
    'no-checkin': 'Thiếu check-in/out',
    insufficient: 'Thiếu giờ',
};

function formatAlertDate(dateStr: string): string {
    const [y, m, d] = dateStr.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    const dow = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][date.getDay()];
    return `${dow} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
}

const AlertRow: React.FC<{ alert: AttendanceAlert }> = ({ alert }) => {
    const cfg = ALERT_CONFIG[alert.level];
    return (
        <div
            className="alert-row"
            style={{ background: cfg.bg, borderLeft: `3px solid ${cfg.color}` }}
        >
            <span className="alert-icon">{cfg.icon}</span>
            <div className="alert-body">
                <span className="alert-date">{formatAlertDate(alert.date)}</span>
                <span className="alert-label" style={{ color: cfg.color }}>{alert.label}</span>
            </div>
            <span
                className="alert-level-badge"
                style={{ color: cfg.color, borderColor: cfg.border, background: cfg.bg }}
            >
                {LEVEL_LABEL[alert.level]}
            </span>
        </div>
    );
};

export const WorkSummary: React.FC<WorkSummaryProps> = React.memo(({ summary, year, month, records, onRefresh }) => {
    const [alertFilter, setAlertFilter] = useState<string>('all');

    const percentage = summary.standardDays > 0
        ? Math.round((summary.actualDays / summary.standardDays) * 100)
        : 0;

    const getProgressColor = (): string => {
        if (percentage >= 100) return 'var(--success)';
        if (percentage >= 80) return 'var(--warning)';
        return 'var(--danger)';
    };

    // T7 chuẩn 4h, T2-T6 chuẩn 8h
    const missingHours = (day: DayRecord): string => {
        const [y, m, d] = day.date.split('-').map(Number);
        return String(Number((getStandardHours(new Date(y, m - 1, d).getDay()) - day.hoursWorked).toFixed(2)));
    };

    const formatDate = (dateStr: string): string => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
    };

    const monthNames = [
        'Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6',
        'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'
    ];

    // Tính alerts từ 30 ngày rolling, sau đó lọc theo tháng đang xem
    const allAlerts = useMemo(() => {
        const alerts = getAttendanceAlerts(records, 30);
        // Chỉ hiển thị alert của tháng đang xem, tránh lẫn tháng khác
        return alerts.filter(a => {
            const [y, m] = a.date.split('-').map(Number);
            return y === year && (m - 1) === month;
        });
    }, [records, year, month]);

    const counts = useMemo(() => ({
        missing: allAlerts.filter(a => a.level === 'missing').length,
        'no-checkin': allAlerts.filter(a => a.level === 'no-checkin').length,
        insufficient: allAlerts.filter(a => a.level === 'insufficient').length,
    }), [allAlerts]);

    const filteredAlerts = useMemo(() =>
        alertFilter === 'all' ? allAlerts : allAlerts.filter(a => a.level === alertFilter),
        [allAlerts, alertFilter]
    );

    return (
        <div className="work-summary">
            <div className="summary-header">
                <h2>📊 Tổng kết {monthNames[month]} {year}</h2>
                <a
                    href="https://wecare-ii.crm5.dynamics.com/main.aspx?appid=7c0ada0d-cf0d-f011-998a-6045bd1cb61e&newWindow=true&pagetype=entitylist&etn=crdfd_bangchamconghangngay&viewid=a0425dbf-9e97-477c-b77e-c98bf88b1657&viewType=1039"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="external-link-icon"
                    title="Xem dữ liệu gốc"
                >
                    🔗
                </a>
            </div>

            <div className="summary-cards">
                <div className="summary-card standard">
                    <div className="card-icon">📋</div>
                    <div className="card-content">
                        <span className="card-value">{summary.standardDays}</span>
                        <span className="card-label">Công chuẩn</span>
                    </div>
                </div>

                <div className="summary-card actual">
                    <div className="card-icon">{summary.actualDays >= summary.standardDays ? '✅' : '⚠️'}</div>
                    <div className="card-content">
                        <span className="card-value">{summary.actualDays.toFixed(2)}</span>
                        <span className="card-label">Công thực tế</span>
                    </div>
                </div>

                <div className="summary-card difference">
                    <div className="card-icon">{summary.actualDays >= summary.standardDays ? '🎉' : '⚠️'}</div>
                    <div className="card-content">
                        <span className={`card-value ${summary.actualDays >= summary.standardDays ? 'positive' : 'negative'}`}>
                            {summary.actualDays >= summary.standardDays ? '+' : ''}
                            {(summary.actualDays - summary.standardDays).toFixed(2)}
                        </span>
                        <span className="card-label">Chênh lệch</span>
                    </div>
                </div>
            </div>

            <div className="progress-section">
                <div className="progress-header">
                    <span>Tiến độ công</span>
                    <span className="progress-percent">{percentage}%</span>
                </div>
                <div className="progress-bar">
                    <div
                        className="progress-fill"
                        style={{
                            width: `${Math.min(percentage, 100)}%`,
                            backgroundColor: getProgressColor()
                        }}
                    />
                </div>
            </div>

            {/* ── 30-day attendance alert panel ── */}
            <div className="alert-panel">
                <div className="alert-panel-header">
                    <span className="alert-panel-title">
                        🔔 Kiểm tra công 30 ngày
                        {allAlerts.length > 0 && (
                            <span className="alert-total-badge">{allAlerts.length}</span>
                        )}
                    </span>
                    {onRefresh && (
                        <button
                            className="alert-refresh-btn"
                            onClick={onRefresh}
                            title="Tải lại dữ liệu mới nhất"
                        >
                            🔄
                        </button>
                    )}
                </div>

                {allAlerts.length > 0 ? (
                    <>
                        {/* Filter chips */}
                        <div className="alert-filters">
                            {(['all', 'missing', 'no-checkin', 'insufficient'] as const).map(f => {
                                const count = f === 'all' ? allAlerts.length : counts[f];
                                const cfg = f === 'all' ? null : ALERT_CONFIG[f];
                                return (
                                    <button
                                        key={f}
                                        className={`alert-chip ${alertFilter === f ? 'active' : ''}`}
                                        style={alertFilter === f && cfg ? {
                                            background: cfg.bg,
                                            borderColor: cfg.border,
                                            color: cfg.color,
                                        } : {}}
                                        onClick={() => setAlertFilter(f)}
                                    >
                                        {f === 'all' ? 'Tất cả' : LEVEL_LABEL[f]}
                                        {count > 0 && <span className="chip-count">{count}</span>}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Alert list */}
                        <div className="alert-list">
                            {filteredAlerts.map(alert => (
                                <AlertRow key={alert.date} alert={alert} />
                            ))}
                        </div>
                    </>
                ) : (
                    <div className="alert-empty">
                        <span>✅</span>
                        <span>Tháng {month + 1} không có vấn đề chấm công trong 30 ngày qua</span>
                    </div>
                )}
            </div>

            {summary.insufficientDays.length > 0 && (
                <div className="insufficient-section">
                    <h3>⚠️ Ngày không đủ công ({summary.insufficientDays.length} ngày)</h3>
                    <div className="insufficient-list">
                        {summary.insufficientDays.map((day: DayRecord) => (
                            <div key={day.date} className="insufficient-item">
                                <span className="insufficient-date">{formatDate(day.date)}</span>
                                <span className="insufficient-hours">
                                    {day.hoursWorked}h (thiếu {missingHours(day)}h)
                                </span>
                                {day.note && <span className="insufficient-note">{day.note}</span>}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
});
