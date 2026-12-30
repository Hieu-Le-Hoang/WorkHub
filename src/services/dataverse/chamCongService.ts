/**
 * Timekeeping (Chấm công) services
 */

import { dataverseConfig } from '@/config/authConfig';
import { DayRecord } from '@/types/types';
import { getStandardHours, getStandardWorkValue, formatDate } from '@/utils/workUtils';
import { createFetchHeaders } from './common';
import { DataverseChamCong, PhieuDangKy, ApprovalStatus, RegistrationType } from './types';
import { fetchPhieuDangKyForMonth } from './registrationService';
import { isVietnamHoliday, getHolidayName } from '@/constants/vietnamHolidays';

/**
 * Fetch timekeeping data from Dataverse
 */
async function fetchTimekeepingData(
    accessToken: string,
    startStr: string,
    startStrNext: string,
    employeeId?: string | null
): Promise<DataverseChamCong[]> {
    let filter = `statecode eq 0 and crdfd_ngay ge ${startStr} and crdfd_ngay lt ${startStrNext}`;
    if (employeeId) {
        filter += ` and _crdfd_tennhanvien_value eq ${employeeId}`;
    }
    const entitySetName = "crdfd_bangchamconghangngaies";
    const url = `${dataverseConfig.baseUrl}/${entitySetName}?$filter=${encodeURIComponent(filter)}`;

    const res = await fetch(url, {
        headers: createFetchHeaders(accessToken),
    });

    if (!res.ok) throw new Error("Failed to fetch timekeeping");
    const json = await res.json();
    return json.value as DataverseChamCong[];
}

/**
 * Transform Dataverse data to DayRecord[]
 */
function transformToRecords(dataverseData: DataverseChamCong[]): DayRecord[] {
    return dataverseData.map(item => {
        const hoursWorked = item.crdfd_sogiolam || 0;
        const datePart = item.crdfd_ngay.split('T')[0];
        const [y, m, d] = datePart.split('-').map(Number);
        const dateObj = new Date(y, m - 1, d);
        const dayOfWeek = dateObj.getDay();
        const standardHours = getStandardHours(dayOfWeek);

        let status: DayRecord['status'] = 'normal';
        const trangthai = (item.crdfd_trangthai || "").toLowerCase();
        const ghichu = (item.crdfd_ghichu || "").toLowerCase();

        // Ưu tiên check danh sách ngày lễ cố định trước (bao gồm cả ngày Dataverse không có text "lễ")
        const isHolidayFixed = isVietnamHoliday(datePart);

        const isHolidayText = trangthai.includes('lễ') || trangthai.includes('holiday') ||
            ghichu.includes('lễ') || ghichu.includes('holiday') ||
            ghichu.includes('cty nghỉ') || ghichu.includes('công ty nghỉ') ||
            ghichu.includes('tết') || trangthai.includes('tết');

        if (isHolidayFixed || isHolidayText) {
            status = 'holiday';
        } else if (trangthai.includes('phép') || trangthai.includes('phep') || trangthai.includes('leave')) {
            status = 'leave';
        } else if (trangthai.includes('trễ') || trangthai.includes('tre') || trangthai.includes('late')) {
            status = 'late';
        } else if (trangthai.includes('nghỉ') || trangthai.includes('nghi') || trangthai.includes('off')) {
            status = 'off';
        }

        const isWorkday = dayOfWeek !== 0;
        const hasLeaveStatus = status === 'leave' || status === 'off' || status === 'holiday';

        if (isWorkday && !hasLeaveStatus && status === 'normal') {
            const checkIn = item.crdfd_checkin;
            const checkOut = item.crdfd_checkout;

            const parseTimeToMinutes = (timeStr?: string): number | null => {
                if (!timeStr) return null;
                if (timeStr === '00:00:00' || timeStr === '--:--' || timeStr === '--:--:--') return null;

                if (timeStr.includes('T') || timeStr.includes('-')) {
                    try {
                        const d = new Date(timeStr);
                        if (!isNaN(d.getTime())) {
                            return d.getHours() * 60 + d.getMinutes();
                        }
                    } catch { }
                }

                const timeParts = timeStr.split(':');
                if (timeParts.length >= 2) {
                    const h = parseInt(timeParts[0]);
                    const m = parseInt(timeParts[1]);
                    if (!isNaN(h) && !isNaN(m)) return h * 60 + m;
                }
                return null;
            };

            const checkInMinutes = parseTimeToMinutes(checkIn);
            const checkOutMinutes = parseTimeToMinutes(checkOut);

            if (checkInMinutes === null || checkOutMinutes === null) {
                status = 'warning';
            }
        }

        let calculatedWorkValue = 0;

        // Ngày Lễ được tính đủ công (paid holiday)
        if (status === 'holiday') {
            calculatedWorkValue = (dayOfWeek === 6) ? 0.5 : 1.0;
        } else if (hoursWorked >= standardHours && standardHours > 0) {
            calculatedWorkValue = (dayOfWeek === 6) ? 0.5 : 1.0;
        } else if (standardHours > 0) {
            const ratio = hoursWorked / standardHours;
            const maxVal = (dayOfWeek === 6) ? 0.5 : 1.0;
            calculatedWorkValue = parseFloat((ratio * maxVal).toFixed(2));
        }

        // Ghi chú ngày lễ nếu chưa có ghi chú
        const holidayName = getHolidayName(datePart);
        const finalNote = item.crdfd_ghichu || (holidayName ? `🎉 ${holidayName}` : undefined);

        return {
            date: datePart,
            hoursWorked,
            status,
            workValue: calculatedWorkValue,
            sogiolam: hoursWorked,
            recordId: item.crdfd_bangchamconghangngayid,
            ghichu: item.crdfd_ghichu,
            note: finalNote,
            checkIn: item.crdfd_checkin,
            checkOut: item.crdfd_checkout,
            registration: item.registration,
        };
    });
}

/**
 * Merge timekeeping and registration data
 */
export function mergeTimekeepingAndRegistration(
    timekeeping: DataverseChamCong[],
    registrations: PhieuDangKy[],
    year: number,
    month: number
): DayRecord[] {
    const recordsMap = new Map<string, DayRecord>();
    const timekeepingRecords = transformToRecords(timekeeping);
    timekeepingRecords.forEach(r => recordsMap.set(r.date, r));

    // Ngày có giờ chấm công thật: phiếu chỉ cộng thêm công, không đổi giờ và trạng thái của ngày
    const clockedDates = new Set(timekeepingRecords.filter(r => r.hoursWorked > 0).map(r => r.date));

    const processRegistration = (reg: PhieuDangKy) => {
        // Phiếu bị từ chối coi như chưa có: vẫn cảnh báo thiếu công và cho tạo phiếu mới
        if (reg.crdfd_captrenduyet === ApprovalStatus.TuChoi) return;
        const isApproved = reg.crdfd_captrenduyet === ApprovalStatus.DaDuyet;

        const start = new Date(reg.crdfd_tungay);
        const end = new Date(reg.crdfd_enngay);
        const lastDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());

        for (let d = new Date(start.getFullYear(), start.getMonth(), start.getDate()); d <= lastDay; d.setDate(d.getDate() + 1)) {
            if (d.getMonth() !== month || d.getFullYear() !== year) continue;

            const dateStr = formatDate(d.getFullYear(), d.getMonth(), d.getDate());
            const existing = recordsMap.get(dateStr);
            const maxWorkVal = getStandardWorkValue(d.getDay());

            // CN không có công chuẩn: chỉ ghi nhận phiếu tăng ca hoặc ngày đã có chấm công
            if (maxWorkVal === 0 && !existing && reg.crdfd_loaiangky !== RegistrationType.TangCa) continue;

            const registrationInfo = {
                id: reg.crdfd_phieuangkyid,
                type: reg.crdfd_loaiangky,
                typeName: getRegistrationTypeName(reg.crdfd_loaiangky),
                hours: reg.crdfd_sogio2 || 0,
                status: getApprovalStatusText(reg.crdfd_captrenduyet),
                reason: reg.crdfd_diengiai
            };

            if (!isApproved) {
                // Phiếu chưa duyệt: không cộng công, chỉ gắn vào ngày đã có dữ liệu để tắt cảnh báo
                if (existing && !existing.registration) existing.registration = registrationInfo;
                continue;
            }

            const hours = getRegistrationHoursOnDay(reg, start, end, d);
            const credit = isPaidRegistration(reg.crdfd_loaiangky) && maxWorkVal > 0
                ? (hours / getStandardHours(d.getDay())) * maxWorkVal
                : 0;

            const record: DayRecord = existing ?? { date: dateStr, hoursWorked: 0, status: 'warning', workValue: 0 };
            record.registration = registrationInfo;
            // Nhiều phiếu cùng ngày thì cộng dồn, không vượt công chuẩn của ngày
            record.workValue = parseFloat(Math.min(record.workValue + credit, Math.max(maxWorkVal, record.workValue)).toFixed(2));

            if (!clockedDates.has(dateStr) && record.status !== 'holiday') {
                record.status = getRegistrationDayStatus(reg.crdfd_loaiangky, record.status);
                if (WORKED_TYPES.includes(reg.crdfd_loaiangky)) {
                    record.hoursWorked = Math.min(record.hoursWorked + hours, getStandardHours(d.getDay()));
                }
            }

            if (reg.crdfd_diengiai) {
                record.note = record.note
                    ? `${record.note} | DK: ${reg.crdfd_diengiai}`
                    : `DK: ${reg.crdfd_diengiai}`;
            }
            recordsMap.set(dateStr, record);
        }
    };

    registrations.forEach(processRegistration);
    return Array.from(recordsMap.values());
}

function getRegistrationTypeName(type: number): string {
    switch (type) {
        case RegistrationType.NghiPhep: return "Nghỉ phép";
        case RegistrationType.LamViecTaiNha: return "Làm việc tại nhà (WFH)";
        case RegistrationType.TangCa: return "Tăng ca";
        case RegistrationType.CongTac: return "Công tác";
        case RegistrationType.DiTreVeSom: return "Đi trễ / Về sớm";
        case RegistrationType.NghiKhongLuong: return "Nghỉ không lương";
        default: return "Khác";
    }
}

export function getApprovalStatusText(status?: number): string {
    switch (status) {
        case ApprovalStatus.ChuaDuyet: return "Chưa duyệt";
        case ApprovalStatus.DaDuyet: return "Đã duyệt";
        case ApprovalStatus.TuChoi: return "Từ chối";
        default: return "Chưa duyệt";
    }
}

/** Phiếu tính là có làm việc: cộng giờ vào ngày chưa có chấm công */
const WORKED_TYPES = [RegistrationType.LamViecTaiNha, RegistrationType.CongTac, RegistrationType.DiTreVeSom];

/** Tăng ca và nghỉ không lương không được cộng vào công chuẩn */
function isPaidRegistration(type: number): boolean {
    return type === RegistrationType.NghiPhep || WORKED_TYPES.includes(type);
}

function getRegistrationDayStatus(type: number, current: DayRecord['status']): DayRecord['status'] {
    switch (type) {
        case RegistrationType.NghiPhep: return 'leave';
        case RegistrationType.LamViecTaiNha:
        case RegistrationType.CongTac: return 'normal';
        case RegistrationType.NghiKhongLuong: return 'off';
        case RegistrationType.DiTreVeSom: return 'late';
        default: return current;
    }
}

/**
 * Số giờ của phiếu rơi vào ngày `day`, tối đa bằng giờ chuẩn của ngày.
 * crdfd_sogio2 là tổng giờ của cả phiếu nên chỉ dùng cho phiếu trong 1 ngày;
 * phiếu nhiều ngày tính theo phần giao với giờ làm 8h-12h, 13h-17h (T7 chỉ buổi sáng).
 */
function getRegistrationHoursOnDay(reg: PhieuDangKy, start: Date, end: Date, day: Date): number {
    const standardHours = getStandardHours(day.getDay());
    if (standardHours === 0) return 0;
    if (start.toDateString() === end.toDateString() && reg.crdfd_sogio2 != null) {
        return Math.min(reg.crdfd_sogio2, standardHours);
    }

    const at = (hour: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour).getTime();
    const shifts = day.getDay() === 6 ? [[8, 12]] : [[8, 12], [13, 17]];
    return shifts.reduce((total, [from, to]) => {
        const overlap = Math.min(end.getTime(), at(to)) - Math.max(start.getTime(), at(from));
        return total + Math.max(overlap, 0) / 3_600_000;
    }, 0);
}

/**
 * Fetch cham cong data (timekeeping + registrations merged)
 */
export async function fetchChamCongData(
    accessToken: string,
    year: number,
    month: number,
    employeeId?: string | null
): Promise<DayRecord[]> {
    const startStr = formatDate(year, month, 1);
    const nextMonthDate = new Date(year, month + 1, 1);
    const startStrNext = formatDate(nextMonthDate.getFullYear(), nextMonthDate.getMonth(), 1);

    const timekeepingPromise = fetchTimekeepingData(accessToken, startStr, startStrNext, employeeId);
    const registrationPromise = employeeId
        ? fetchPhieuDangKyForMonth(accessToken, employeeId, startStr, startStrNext)
        : Promise.resolve([]);

    try {
        const [timekeepingData, registrationData] = await Promise.all([timekeepingPromise, registrationPromise]);
        return mergeTimekeepingAndRegistration(timekeepingData, registrationData, year, month);
    } catch (e) {
        console.error("Error fetching data:", e);
        throw e;
    }
}

/**
 * Update check-in/check-out time
 */
export async function updateChamCongTime(
    accessToken: string,
    recordId: string,
    checkIn?: string,
    checkOut?: string,
    sogiolam?: number,
    ghichu?: string
): Promise<boolean> {
    const url = `${dataverseConfig.baseUrl}/crdfd_bangchamconghangngaies(${recordId})`;

    const payload: Record<string, unknown> = {};
    if (checkIn !== undefined) payload.crdfd_checkin = checkIn;
    if (checkOut !== undefined) payload.crdfd_checkout = checkOut;
    if (sogiolam !== undefined) payload.crdfd_sogiolam = sogiolam;
    if (ghichu !== undefined) payload.crdfd_ghichu = ghichu;

    try {
        const response = await fetch(url, {
            method: "PATCH",
            headers: {
                ...createFetchHeaders(accessToken),
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload)
        });

        if (response.ok) {
            return true;
        } else {
            console.error("Error updating time:", response.status, await response.text());
            return false;
        }
    } catch (e) {
        console.error("Exception updating time:", e);
        return false;
    }
}

