import React, { useState, useEffect } from 'react';
import { TeamRegistration, updatePhieuDangKy, RegistrationType, ApprovalStatus, getAccessToken } from '@/services/dataverse';
import { useMsal } from '@azure/msal-react';
import { Save } from 'lucide-react';
import { utcToVnInputValue } from '@/lib/dateUtils';
import { HINH_THUC_MAP } from '@/constants/registrationConstants';
import { LeaveBalanceBox } from '@/components/LeaveBalanceBox';

interface LeaveDetailModalProps {
    registration: TeamRegistration;
    /** Nhân viên đang đăng nhập: không được tự duyệt phiếu của chính mình */
    employeeId: string | null;
    onClose: () => void;
    onUpdateSuccess: (updatedRegistration: TeamRegistration) => void;
}

export const LeaveDetailModal: React.FC<LeaveDetailModalProps> = ({ registration, employeeId, onClose, onUpdateSuccess }) => {
    const { instance, accounts } = useMsal();
    const [processing, setProcessing] = useState(false);

    // Initialize form data directly from props
    const [editData, setEditData] = useState({
        type: registration.crdfd_loaiangky,
        startDate: utcToVnInputValue(registration.crdfd_tungay),
        endDate: utcToVnInputValue(registration.crdfd_enngay),
        hours: registration.crdfd_sogio2 || 0,
        reason: registration.crdfd_diengiai || '',
        quanLyTructiep: registration.crdfd_quanlytructiep || '',
        capTrenDuyet: registration.crdfd_captrenduyet || ApprovalStatus.ChuaDuyet,
        hinhThuc: registration.crdfd_hinhthuc || '',
        soNgay: registration.cr1bb_songay || 0
    });

    // Update form data if registration prop changes
    useEffect(() => {
        setEditData({
            type: registration.crdfd_loaiangky,
            startDate: utcToVnInputValue(registration.crdfd_tungay),
            endDate: utcToVnInputValue(registration.crdfd_enngay),
            hours: registration.crdfd_sogio2 || 0,
            reason: registration.crdfd_diengiai || '',
            quanLyTructiep: registration.crdfd_quanlytructiep || '',
            capTrenDuyet: registration.crdfd_captrenduyet || ApprovalStatus.ChuaDuyet,
            hinhThuc: registration.crdfd_hinhthuc || '',
            soNgay: registration.cr1bb_songay || 0
        });
    }, [registration]);

    // Modal chỉ lưu trạng thái duyệt; các trường khác sửa trong Dynamics nên để chỉ đọc
    const hinhThucLabel = (HINH_THUC_MAP[registration.crdfd_loaiangky] || [])
        .find(h => h.value === registration.crdfd_hinhthuc)?.label || '-';

    const isOwn = registration._crdfd_nhanvien_value === employeeId;

    const handleSave = async () => {
        if (!accounts[0] || isOwn) return;
        setProcessing(true);
        try {
            const token = await getAccessToken(instance, accounts[0]);
            // Chỉ cập nhật trạng thái duyệt (crdfd_captrenduyet)
            const success = await updatePhieuDangKy(token, registration.crdfd_phieuangkyid, {
                capTrenDuyet: Number(editData.capTrenDuyet),
            });

            if (success) {
                onUpdateSuccess({
                    ...registration,
                    crdfd_captrenduyet: Number(editData.capTrenDuyet),
                });
                onClose();
            } else {
                alert("Có lỗi xảy ra khi cập nhật!");
            }
        } catch (e) {
            console.error(e);
            alert("Lỗi kết nối!");
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div className="modal-overlay">
            <div className="modal-content modal-content-expanded flex flex-col overflow-hidden">
                <div className="modal-header shrink-0">
                    <h2>Chi tiết phiếu đăng ký</h2>
                    <button className="close-btn" onClick={onClose}>&times;</button>
                </div>

                <div className="modal-body p-5">
                    <div className="modal-grid-2">
                        {/* Panel trái - Thời gian & Loại hình */}
                        <div className="modal-panel modal-panel-left">
                            <div className="form-group">
                                <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Loại đăng ký</label>
                                <select
                                    className="w-full bg-[var(--fill-subtle)] border border-[var(--border)] rounded-lg p-2 text-sm text-[var(--text-primary)] focus:outline-none cursor-not-allowed"
                                    value={editData.type}
                                    title="Loại đăng ký"
                                    disabled
                                >
                                    <option value={RegistrationType.NghiPhep}>Nghỉ phép</option>
                                    <option value={RegistrationType.DiTreVeSom}>Đi trễ / Về sớm</option>
                                    <option value={RegistrationType.LamViecTaiNha}>Làm việc tại nhà</option>
                                    <option value={RegistrationType.TangCa}>Tăng ca</option>
                                    <option value={RegistrationType.CongTac}>Công tác</option>
                                    <option value={RegistrationType.NghiKhongLuong}>Nghỉ không lương</option>
                                </select>
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Từ ngày</label>
                                    <input
                                        type="datetime-local"
                                        className="w-full bg-[var(--fill-subtle)] border border-[var(--border)] rounded-lg p-2 text-sm text-[var(--text-primary)] focus:outline-none cursor-not-allowed"
                                        value={editData.startDate}
                                        title="Từ ngày"
                                        readOnly
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Đến ngày</label>
                                    <input
                                        type="datetime-local"
                                        className="w-full bg-[var(--fill-subtle)] border border-[var(--border)] rounded-lg p-2 text-sm text-[var(--text-primary)] focus:outline-none cursor-not-allowed"
                                        value={editData.endDate}
                                        title="Đến ngày"
                                        readOnly
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Số ngày nghỉ phép</label>
                                <input
                                    type="number"
                                    step="0.5"
                                    className="w-full bg-[var(--fill-subtle)] border border-[var(--border)] rounded-lg p-2 text-sm text-[var(--text-muted)] focus:outline-none cursor-not-allowed"
                                    value={editData.soNgay}
                                    title="Số ngày (tự động tính từ hệ thống)"
                                    readOnly
                                />
                            </div>

                            {editData.type !== RegistrationType.NghiPhep && (
                                <div className="form-group">
                                    <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Hình thức</label>
                                    <input
                                        type="text"
                                        className="w-full bg-[var(--fill-subtle)] border border-[var(--border)] rounded-lg p-2 text-sm text-[var(--text-primary)] focus:outline-none cursor-not-allowed"
                                        value={hinhThucLabel}
                                        title="Hình thức"
                                        readOnly
                                    />
                                </div>
                            )}
                        </div>

                        {/* Panel phải - Phê duyệt & Ghi chú */}
                        <div className="modal-panel">
                            <div className="form-group">
                                <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Quản lý trực tiếp</label>
                                <input
                                    type="text"
                                    className="w-full bg-[var(--fill-subtle)] border border-[var(--border)] rounded-lg p-2 text-sm text-[var(--text-muted)] focus:outline-none cursor-not-allowed"
                                    value={editData.quanLyTructiep}
                                    readOnly
                                    title="Quản lý trực tiếp (Chỉ đọc)"
                                />
                            </div>

                            <LeaveBalanceBox
                                employeeId={registration._crdfd_nhanvien_value}
                                year={new Date(registration.crdfd_tungay).getFullYear()}
                                type={registration.crdfd_loaiangky}
                            />

                            <div className="form-group">
                                <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Cấp trên duyệt</label>
                                <select
                                    className="w-full bg-[var(--bg-input)] border border-[var(--border-control)] rounded-lg p-2 text-sm text-[var(--text-primary)] focus:ring-2 focus:ring-[var(--border-accent)] outline-none transition-all"
                                    value={editData.capTrenDuyet}
                                    title={isOwn ? 'Phiếu của bạn do quản lý trực tiếp duyệt' : 'Cấp trên duyệt'}
                                    disabled={isOwn}
                                    onChange={e => setEditData({ ...editData, capTrenDuyet: Number(e.target.value) })}
                                >
                                    <option value={ApprovalStatus.ChuaDuyet}>Chưa duyệt</option>
                                    <option value={ApprovalStatus.DaDuyet}>Đã duyệt</option>
                                    <option value={ApprovalStatus.TuChoi}>Từ chối</option>
                                </select>
                            </div>

                            <div className="form-group flex-1 flex flex-col">
                                <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">Lý do / Diễn giải</label>
                                <textarea
                                    className="w-full flex-1 bg-[var(--fill-subtle)] border border-[var(--border)] rounded-lg p-2 text-sm text-[var(--text-primary)] focus:outline-none cursor-not-allowed resize-none"
                                    value={editData.reason}
                                    title="Lý do"
                                    readOnly
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {!isOwn && (
                <div className="modal-footer flex justify-center items-center bg-[var(--fill-subtle)] p-6 rounded-b-2xl border-t border-[var(--border)]">
                    <button
                        className="btn btn-primary w-full sm:w-64 flex items-center justify-center gap-3 bg-[var(--accent-primary)] hover:bg-[var(--accent-secondary)] text-[var(--on-accent)] px-8 py-3 rounded-xl transition-all font-bold"
                        onClick={handleSave}
                        disabled={processing}
                    >
                        {processing ? (
                            <>
                                <div className="w-5 h-5 border-2 border-[var(--on-accent)]/30 border-t-[var(--on-accent)] rounded-full animate-spin"></div>
                                Đang lưu...
                            </>
                        ) : (
                            <>
                                <Save size={20} /> Lưu thông tin
                            </>
                        )}
                    </button>
                </div>
                )}
            </div>
        </div>
    );
};
