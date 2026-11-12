import { useEffect, useState, FC } from 'react';
import { useMsal } from '@azure/msal-react';
import { fetchLeaveBalance, getAccessToken, LeaveBalance, RegistrationType } from '@/services/dataverse';

interface LeaveBalanceBoxProps {
    employeeId: string | null | undefined;
    year: number;
    type?: number; // Loại đăng ký đang chọn -> làm nổi dòng tương ứng
}

/** Số dư phép / WFH realtime của nhân viên (bảng cr1bb_theodoiphepnam), read-only. */
export const LeaveBalanceBox: FC<LeaveBalanceBoxProps> = ({ employeeId, year, type }) => {
    const { instance, accounts } = useMsal();
    const [balance, setBalance] = useState<LeaveBalance | null>(null);
    const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');

    useEffect(() => {
        if (!employeeId || !accounts[0]) return;
        let cancelled = false;
        setStatus('loading');
        getAccessToken(instance, accounts[0])
            .then(token => fetchLeaveBalance(token, employeeId, year))
            .then(result => {
                if (cancelled) return;
                setBalance(result);
                setStatus(result ? 'ok' : 'error');
            })
            .catch(() => { if (!cancelled) setStatus('error'); });
        return () => { cancelled = true; };
    }, [employeeId, year, instance, accounts]);

    if (!employeeId) return null;

    if (status !== 'ok' || !balance) {
        return (
            <div className="leave-balance-box">
                <span className="leave-balance-label">
                    {status === 'loading' ? 'Đang tải số dư phép...' : 'Không lấy được số dư phép / WFH'}
                </span>
            </div>
        );
    }

    const rows = [
        { key: RegistrationType.NghiPhep, label: 'Phép còn được đăng ký', value: balance.phepConLai },
        { key: RegistrationType.LamViecTaiNha, label: 'WFH còn lại năm nay', value: balance.wfhConLai },
    ];

    return (
        <div className="leave-balance-box">
            {rows.map(r => {
                const empty = r.value === null || r.value <= 0;
                return (
                    <div key={r.key} className={`leave-balance-row ${type === r.key ? 'active' : ''}`}>
                        <span className="leave-balance-label">{r.label}</span>
                        <span className={`leave-balance-value ${empty ? 'empty' : ''}`}>
                            {r.value === null ? '—' : r.value} ngày
                        </span>
                    </div>
                );
            })}
        </div>
    );
};
