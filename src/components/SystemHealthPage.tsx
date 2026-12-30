import React from 'react';
import { useMsal, useIsAuthenticated } from '@azure/msal-react';
import {
    Activity, Cloud, Shield, Zap, Globe,
    ExternalLink, RefreshCw, AlertTriangle, CheckCircle, Clock,
} from 'lucide-react';
import { acquireToken } from '@/services/azure/tokenService';
import { fetchHealthData, HealthData, mapStatus } from '@/services/azure/healthService';
import { graphConfig } from '@/config/authConfig';
import { useApiData } from '@/hooks/useApiData';

const statusLabels: Record<string, { label: string; color: string }> = {
    healthy: { label: 'Operational', color: 'var(--success-text)' },
    degraded: { label: 'Degraded', color: 'var(--warning-text)' },
    outage: { label: 'Outage', color: 'var(--danger-text)' },
    unknown: { label: 'Unknown', color: 'var(--text-muted)' },
};

const serviceIcons: Record<string, React.ReactNode> = {
    'Exchange Online': <Cloud size={16} />,
    'Microsoft Teams': <Activity size={16} />,
    'SharePoint Online': <Globe size={16} />,
    'Microsoft 365 suite': <Shield size={16} />,
    'Power Platform': <Zap size={16} />,
};

const portalLinks = [
    { icon: <Activity size={18} />, title: 'Azure Service Health', url: 'https://portal.azure.com/#view/Microsoft_Azure_Health/AzureHealthBrowseBlade', description: 'Azure resource health' },
    { icon: <Cloud size={18} />, title: 'M365 Service Health', url: 'https://admin.microsoft.com/Adminportal/Home#/servicehealth', description: 'Microsoft 365 status' },
    { icon: <Zap size={18} />, title: 'PP Service Health', url: 'https://admin.powerplatform.microsoft.com/servicehealth', description: 'Power Platform health' },
];

export const SystemHealthPage: React.FC = () => {
    const { instance, accounts } = useMsal();
    const isAuthenticated = useIsAuthenticated();
    
    const { data: data, loading, error, refresh: loadData } = useApiData<HealthData | null>({
        key: `system_health_${accounts[0]?.homeAccountId || 'default'}`,
        fetcher: async () => {
            const token = await acquireToken(instance, accounts[0], graphConfig.scopes);
            return await fetchHealthData(token);
        },
        enabled: isAuthenticated && accounts.length > 0,
        initialData: null
    });

    const healthyCount = data ? data.services.filter(s => mapStatus(s.status) === 'healthy').length : 0;
    const issueCount = data ? data.services.length - healthyCount : 0;

    return (
        <div className="health-page">
            {/* Stats */}
            <div className="billing-stats">
                <div className="billing-stat-card">
                    <div className="billing-stat-header">
                        <span className="billing-stat-label">Services</span>
                        <div className="billing-stat-icon" style={{ color: 'var(--icon-purple)', background: 'color-mix(in srgb, var(--icon-purple) 10%, transparent)' }}>
                            <Activity size={20} />
                        </div>
                    </div>
                    <span className="billing-stat-value">{loading ? '...' : data ? data.services.length : '—'}</span>
                </div>
                <div className="billing-stat-card">
                    <div className="billing-stat-header">
                        <span className="billing-stat-label">Operational</span>
                        <div className="billing-stat-icon" style={{ color: 'var(--success)', background: 'color-mix(in srgb, var(--success) 10%, transparent)' }}>
                            <CheckCircle size={20} />
                        </div>
                    </div>
                    <span className="billing-stat-value">{loading ? '...' : data ? healthyCount : '—'}</span>
                </div>
                <div className="billing-stat-card">
                    <div className="billing-stat-header">
                        <span className="billing-stat-label">Issues</span>
                        <div className="billing-stat-icon" style={{ color: issueCount > 0 ? 'var(--danger)' : 'var(--success)', background: issueCount > 0 ? 'color-mix(in srgb, var(--danger) 10%, transparent)' : 'color-mix(in srgb, var(--success) 10%, transparent)' }}>
                            <AlertTriangle size={20} />
                        </div>
                    </div>
                    <span className="billing-stat-value">{loading ? '...' : data ? issueCount : '—'}</span>
                </div>
                <div className="billing-stat-card">
                    <div className="billing-stat-header">
                        <span className="billing-stat-label">Active Incidents</span>
                        <div className="billing-stat-icon" style={{ color: 'var(--warning)', background: 'color-mix(in srgb, var(--warning) 10%, transparent)' }}>
                            <Clock size={20} />
                        </div>
                    </div>
                    <span className="billing-stat-value">{loading ? '...' : data ? data.activeIssues.length : '—'}</span>
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="billing-error">
                    <AlertTriangle size={20} />
                    <div>
                        <strong>Cannot load service health</strong>
                        <p>{error}</p>
                    </div>
                    <button onClick={() => loadData()} className="billing-retry-btn">
                        <RefreshCw size={14} /> Thử lại
                    </button>
                </div>
            )}

            {/* Service Health Grid */}
            {data && data.services.length > 0 && (
                <div className="billing-section">
                    <div className="billing-section-header">
                        <h3>Microsoft 365 Service Health</h3>
                        <button onClick={() => loadData()} className="billing-refresh-btn" disabled={loading} title="Refresh">
                            <RefreshCw size={14} className={loading ? 'spin' : ''} />
                        </button>
                    </div>
                    <div className="health-services-grid">
                        {data.services.map((service) => {
                            const mappedStatus = mapStatus(service.status);
                            const statusInfo = statusLabels[mappedStatus];
                            return (
                                <div key={service.id} className="health-service-card">
                                    <div className="health-service-header">
                                        <span className="health-service-name">
                                            {serviceIcons[service.service] || <Cloud size={16} />}
                                            {service.service}
                                        </span>
                                        <div className={`health-status-dot ${mappedStatus}`} title={statusInfo.label} />
                                    </div>
                                    <span className="health-service-desc">
                                        <span className="license-status-badge" style={{ color: statusInfo.color, background: `color-mix(in srgb, ${statusInfo.color} 10%, transparent)` }}>
                                            {statusInfo.label}
                                        </span>
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Active Issues */}
            {data && data.activeIssues.length > 0 && (
                <div className="billing-section">
                    <h3>Active Issues ({data.activeIssues.length})</h3>
                    <div className="billing-table-wrapper">
                        <table className="billing-table">
                            <thead>
                                <tr>
                                    <th>Service</th>
                                    <th>Issue</th>
                                    <th>Status</th>
                                    <th>Started</th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.activeIssues.map((issue) => (
                                    <tr key={issue.id}>
                                        <td className="billing-table-name">{issue.service}</td>
                                        <td>{issue.title}</td>
                                        <td>
                                            <span className="license-status-badge" style={{
                                                color: statusLabels[mapStatus(issue.status)]?.color || 'var(--text-muted)',
                                                background: `color-mix(in srgb, ${statusLabels[mapStatus(issue.status)]?.color || 'var(--text-muted)'} 10%, transparent)`,
                                            }}>
                                                {issue.classification || issue.status}
                                            </span>
                                        </td>
                                        <td className="billing-table-type">
                                            {new Date(issue.startDateTime).toLocaleDateString('vi-VN')}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Loading */}
            {loading && !data && (
                <div className="billing-loading">
                    <div className="spinner"></div>
                    <p>Đang tải service health...</p>
                </div>
            )}

            {/* Portal Links */}
            <div className="billing-section">
                <h3>Health Portals</h3>
                <div className="management-grid">
                    {portalLinks.map((link) => (
                        <a key={link.title} href={link.url} target="_blank" rel="noopener noreferrer" className="management-card">
                            <div className="management-card-content">
                                <span className="management-card-icon">{link.icon}</span>
                                <div>
                                    <h3>{link.title}</h3>
                                    <p>{link.description}</p>
                                </div>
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
