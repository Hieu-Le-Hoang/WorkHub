/**
 * Bảng chấm công tháng (crdfd_bangchamcong) — leader xác nhận công cho nhân viên trực tiếp quản lý.
 * Rule HR: ngày 1 hằng tháng, QLTT xác nhận công của tháng trước.
 */

import { dataverseConfig } from '@/config/authConfig';
import { createFetchHeaders, createFetchHeadersWithAnnotations } from './common';

/** OptionSet cr1bb_qlttduyetcong */
export enum QlttDuyetCong {
    ChuaDuyet = 283640000,
    DaDuyet = 283640001,
}

export interface BangChamCong {
    crdfd_bangchamcongid: string;
    crdfd_manhanvien?: string;
    employeeName: string;
    cr1bb_phongban?: string;
    cr1bb_tongcongquery?: number;
    cr1bb_congchuan?: number;
    crdfd_sogiocongthucte?: number;
    crdfd_tongsogiolam?: number;
    crdfd_ngayphep?: number;
    crdfd_songaynghikhongluong?: number;
    crdfd_lamonline?: number;
    crdfd_congcom?: number;
    cr1bb_congthuviec?: number;
    cr1bb_qlttduyetcong?: number;
    cr1bb_thoigianduyet?: string;
    approverName?: string;
}

const SELECT = [
    'crdfd_bangchamcongid', 'crdfd_manhanvien', '_crdfd_tennhanvien_value', 'cr1bb_phongban',
    'cr1bb_tongcongquery', 'cr1bb_congchuan', 'crdfd_sogiocongthucte', 'crdfd_tongsogiolam',
    'crdfd_ngayphep', 'crdfd_songaynghikhongluong', 'crdfd_lamonline',
    'crdfd_congcom', 'cr1bb_congthuviec',
    'cr1bb_qlttduyetcong', 'cr1bb_thoigianduyet', '_cr1bb_nguoiduyet_value',
].join(',');

const FORMATTED = '@OData.Community.Display.V1.FormattedValue';

async function queryBangChamCong(accessToken: string, condition: string, year: number, month0: number): Promise<BangChamCong[]> {
    const filter = `statecode eq 0 and crdfd_nam eq ${year} and crdfd_thang eq ${month0 + 1} and ${condition}`;
    const url = `${dataverseConfig.baseUrl}/crdfd_bangchamcongs?$filter=${encodeURIComponent(filter)}&$select=${SELECT}&$orderby=crdfd_manhanvien asc`;

    const response = await fetch(url, { headers: createFetchHeadersWithAnnotations(accessToken) });
    if (!response.ok) {
        console.error('Error fetching timesheet:', response.status, await response.text());
        throw new Error(`Dataverse Error (${response.status})`);
    }

    const data = await response.json();
    return (data.value || []).map((item: Record<string, unknown>) => ({
        ...item,
        employeeName: (item[`_crdfd_tennhanvien_value${FORMATTED}`] as string) || 'Unknown',
        approverName: item[`_cr1bb_nguoiduyet_value${FORMATTED}`] as string | undefined,
    })) as BangChamCong[];
}

/** OptionSet crdfd_trangthai (crdfd_employee): Đã nghỉ */
const TRANG_THAI_DA_NGHI = 191920004;

/**
 * Bảng công tháng của team (nhân viên có Direct Management = managerId).
 * Nhân viên đã nghỉ bị ẩn từ tháng nghỉ trở đi, các tháng trước đó vẫn xem được.
 * @param month0 tháng 0-indexed (giống state year/month trong App)
 */
export function fetchTeamBangChamCong(accessToken: string, managerId: string, year: number, month0: number): Promise<BangChamCong[]> {
    // cr1bb_ngaynghi lưu 0h giờ VN (UTC+7)
    const nextMonthStart = new Date(Date.UTC(year, month0 + 1, 1, -7)).toISOString();
    const notResigned = `(crdfd_Tennhanvien/crdfd_trangthai ne ${TRANG_THAI_DA_NGHI} or crdfd_Tennhanvien/cr1bb_ngaynghi ge ${nextMonthStart})`;
    return queryBangChamCong(accessToken, `crdfd_Tennhanvien/_crdfd_quanlytructiep_value eq ${managerId} and ${notResigned}`, year, month0);
}

/** Bảng công tháng của chính mình (chỉ xem, QLTT của mình duyệt) */
export function fetchOwnBangChamCong(accessToken: string, employeeId: string, year: number, month0: number): Promise<BangChamCong[]> {
    return queryBangChamCong(accessToken, `_crdfd_tennhanvien_value eq ${employeeId}`, year, month0);
}

/** Leader xác nhận công: set Đã duyệt + người duyệt + thời gian duyệt */
export async function approveBangChamCong(
    accessToken: string,
    recordId: string,
    approverEmployeeId: string
): Promise<void> {
    const url = `${dataverseConfig.baseUrl}/crdfd_bangchamcongs(${recordId})`;
    const payload = {
        cr1bb_qlttduyetcong: QlttDuyetCong.DaDuyet,
        'cr1bb_Nguoiduyet@odata.bind': `/crdfd_employees(${approverEmployeeId})`,
        cr1bb_thoigianduyet: new Date().toISOString(),
    };

    const response = await fetch(url, {
        method: 'PATCH',
        headers: { ...createFetchHeaders(accessToken), 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
    });
    if (!response.ok) {
        const errorText = await response.text();
        console.error('Error approving timesheet:', response.status, errorText);
        throw new Error(`Dataverse Error (${response.status})`);
    }
}
