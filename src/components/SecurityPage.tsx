import React from 'react';
import { useMsal, useIsAuthenticated } from '@azure/msal-react';
import {
    Shield, AlertTriangle, Users, RefreshCw, ExternalLink,
    CheckCircle, Clock, XCircle,
} from 'lucide-react';
import { acquireToken } from '@/services/azure/tokenService';
import { fetchSecurityData, SecurityData } from '@/services/azure/securityService';
import { graphConfig } from '@/config/authConfig';
import { useApiData } from '@/hooks/useApiData';

const severityColors: Record<string, { color: string; bg: string }> = {
    high: { color: 'var(--danger-text)', bg: 'color-mix(in srgb, var(--danger) 10%, transparent)' },
    medium: { color: 'var(--warning-text)', bg: 'color-mix(in srgb, var(--warning) 10%, transparent)' },
    low: { color: 'var(--success-text)', bg: 'color-mix(in srgb, var(--success) 10%, transparent)' },
    informational: { color: 'var(--icon-blue-text)', bg: 'color-mix(in srgb, var(--icon-blue) 10%, transparent)' },
    unknown: { color: 'var(--text-muted)', bg: 'color-mix(in srgb, var(--text-muted) 10%, transparent)' },
};

const riskColors: Record<string, { color: string; bg: string }> = {
    high: { color: 'var(--danger-text)', bg: 'color-mix(in srgb, var(--danger) 10%, transparent)' },
    medium: { color: 'var(--warning-text)', bg: 'color-mix(in srgb, var(--warning) 10%, transparent)' },
    low: { color: 'var(--success-text)', bg: 'color-mix(in srgb, var(--success) 10%, transparent)' },
    none: { color: 'var(--text-muted)', bg: 'color-mix(in srgb, var(--text-muted) 10%, transparent)' },
    hidden: { color: 'var(--text-muted)', bg: 'color-mix(in srgb, var(--text-muted) 10%, transparent)' },
};

export const SecurityPage: React.FC = () => {
    const { instance, accounts } = useMsal();
    const isAuthenticated = useIsAuthenticated();
    
    const { data: data, loading, error, refresh: loadData } = useApiData<SecurityData | null>({
        key: `security_data_${accounts[0]?.homeAccountId || 'default'}`,
        fetcher: async () => {
            const token = await acquireToken(instance, accounts[0], graphConfig.scopes);
            return await fetchSecurityData(token);
        },
        enabled: isAuthenticated && accounts.length > 0,
        initialData: null
    });

    const highRiskCount = data?.riskyUsers?.filter(u => u.riskLevel === 'high').length || 0;
    const highAlerts = data?.alerts?.filter(a => a.severity === 'high').length || 0;

    return (
        <div className="health-page">
            {/* Stats */}
            <div className="billing-stats">
                <div className="billing-stat-card">
                    <div className="billing-stat-header">
                        <span className="billing-stat-label">Risky Users</span>
                        <div className="billing-stat-icon" style={{ color: 'var(--warning)', background: 'color-mix(in srgb, var(--warning) 10%, transparent)' }}>
                            <Users size={20} />
                        </div>
                    </div>
                    <span className="billing-stat-value">{loading ? '...' : data?.riskyUsers ? data.riskyUsers.length : '—'}</span>
                </div>
                <div className="billing-stat-card">
                    <div className="billing-stat-header">
                        <span className="billing-stat-label">High Risk</span>
                        <div className="billing-stat-icon" style={{ color: highRiskCount > 0 ? 'var(--danger)' : 'var(--success)', background: highRiskCount > 0 ? 'color-mix(in srgb, var(--danger) 10%, transparent)' : 'color-mix(in srgb, var(--success) 10%, transparent)' }}>
                            <AlertTriangle size={20} />
                        </div>
                    </div>
                    <span className="billing-stat-value">{loading ? '...' : data?.riskyUsers ? highRiskCount : '—'}</span>
                </div>
                <div className="billing-stat-card">
                    <div className="billing-stat-header">
                        <span className="billing-stat-label">Security Alerts</span>
                        <div className="billing-stat-icon" style={{ color: 'var(--icon-purple)', background: 'color-mix(in srgb, var(--icon-purple) 10%, transparent)' }}>
                            <Shield size={20} />
                        </div>
                    </div>
                    <span className="billing-stat-value">{loading ? '...' : data?.alerts ? data.alerts.length : '—'}</span>
                </div>
                <div className="billing-stat-card">
                    <div className="billing-stat-header">
                        <span className="billing-stat-label">High Severity</span>
                        <div className="billing-stat-icon" style={{ color: highAlerts > 0 ? 'var(--danger)' : 'var(--success)', background: highAlerts > 0 ? 'color-mix(in srgb, var(--danger) 10%, transparent)' : 'color-mix(in srgb, var(--success) 10%, transparent)' }}>
                            <XCircle size={20} />
                        </div>
                    </div>
                    <span className="billing-stat-value">{loading ? '...' : data?.alerts ? highAlerts : '—'}</span>
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="billing-error">
                    <AlertTriangle size={20} />
                    <div><strong>Cannot load security data</strong><p>{error}</p></div>
                    <button onClick={() => loadData()} className="billing-retry-btn"><RefreshCw size={14} /> Thử lại</button>
                </div>
            )}

            {/* Loading */}
            {loading && !data && (
                <div className="billing-loading"><div className="spinner"></div><p>Đang tải security data...</p></div>
            )}

            {data && !loading && (!data.riskyUsers || !data.alerts) && (
                <div className="billing-error">
                    <AlertTriangle size={20} />
                    <div>
                        <strong>Không tải được {[!data.riskyUsers && 'Risky Users', !data.alerts && 'Security Alerts'].filter(Boolean).join(' và ')}</strong>
                        <p>Tài khoản có thể thiếu quyền đọc trên Microsoft Graph.</p>
                    </div>
                    <button onClick={() => loadData()} className="billing-retry-btn"><RefreshCw size={14} /> Thử lại</button>
                </div>
            )}

            {/* Risky Users */}
            {data?.riskyUsers && data.riskyUsers.length > 0 && (
                <div className="billing-section">
                    <div className="billing-section-header">
                        <h3>Risky Users ({data.riskyUsers.length})</h3>
                        <button onClick={() => loadData()} className="billing-refresh-btn" disabled={loading} title="Refresh">
                            <RefreshCw size={14} className={loading ? 'spin' : ''} />
                        </button>
                    </div>
                    <div className="billing-table-wrapper">
                        <table className="billing-table">
                            <thead>
                                <tr>
                                    <th>User</th>
                                    <th>Risk Level</th>
                                    <th>Risk State</th>
                                    <th>Detail</th>
                                    <th>Last Updated</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.riskyUsers.map(user => {
                                    const risk = riskColors[user.riskLevel] || riskColors.none;
                                    return (
                                        <tr key={user.id}>
                                            <td className="billing-table-name">{user.userDisplayName}</td>
                                            <td>
                                                <span className="license-status-badge" style={{ color: risk.color, background: risk.bg }}>
                                                    {user.riskLevel}
                                                </span>
                                            </td>
                                            <td>{user.riskState}</td>
                                            <td className="billing-table-type">{user.riskDetail || '—'}</td>
                                            <td className="billing-table-type">
                                                <Clock size={12} /> {new Date(user.riskLastUpdatedDateTime).toLocaleDateString('vi-VN')}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {data?.riskyUsers?.length === 0 && !loading && (
                <div className="billing-section">
                    <h3>Risky Users</h3>
                    <div className="billing-loading" style={{ padding: '2rem' }}>
                        <CheckCircle size={28} color="var(--success)" />
                        <p>Không có user nào có risk — hệ thống an toàn ✅</p>
                    </div>
                </div>
            )}

            {/* Security Alerts */}
            {data?.alerts && data.alerts.length > 0 && (
                <div className="billing-section">
                    <h3>Security Alerts ({data.alerts.length})</h3>
                    <div className="billing-table-wrapper">
                        <table className="billing-table">
                            <thead>
                                <tr>
                                    <th>Title</th>
                                    <th>Severity</th>
                                    <th>Category</th>
                                    <th>Status</th>
                                    <th>Created</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.alerts.map(alert => {
                                    const sev = severityColors[alert.severity] || severityColors.unknown;
                                    return (
                                        <tr key={alert.id}>
                                            <td className="billing-table-name">{alert.title}</td>
                                            <td>
                                                <span className="license-status-badge" style={{ color: sev.color, background: sev.bg }}>
                                                    {alert.severity}
                                                </span>
                                            </td>
                                            <td>{alert.category}</td>
                                            <td>{alert.status}</td>
                                            <td className="billing-table-type">
                                                {new Date(alert.createdDateTime).toLocaleDateString('vi-VN')}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Portal Links */}
            <div className="billing-section">
                <h3>Security Portals</h3>
                <div className="management-grid">
                    {[
                        { title: 'Entra Risky Users', url: 'https://entra.microsoft.com/#view/Microsoft_AAD_IAM/RiskyUsersBlade', description: 'Identity Protection' },
                        { title: 'Security Alerts', url: 'https://security.microsoft.com/alerts', description: 'Microsoft 365 Defender' },
                        { title: 'Conditional Access', url: 'https://entra.microsoft.com/#view/Microsoft_AAD_ConditionalAccess/ConditionalAccessBlade', description: 'Access policies' },
                    ].map(link => (
                        <a key={link.title} href={link.url} target="_blank" rel="noopener noreferrer" className="management-card">
                            <div className="management-card-content">
                                <span className="management-card-icon"><Shield size={18} /></span>
                                <div><h3>{link.title}</h3><p>{link.description}</p></div>
                            </div>
                            <span className="management-card-arrow-container">
                                <ExternalLink size={14} className="management-card-arrow" />
                            </span>
                        </a>
                    ))}
                </div>
            </div>
        </div>
    );
};
