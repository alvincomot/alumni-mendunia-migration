<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\AuthenticatedAccess;
use App\Services\ReportQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    private const HEADERS = [
        'Nama alumni', 'Sekolah', 'Tahun kelulusan', 'Jurusan', 'Negara tujuan',
        'Status penempatan', 'Status perolehan penempatan', 'LPK / Sending Organization / P3MI (Penyalur)',
        'Sektor pekerjaan', 'Perusahaan/pemberi kerja (data historis)', 'Rencana berangkat',
        'Keberangkatan aktual', 'Mulai bekerja', 'Selesai kontrak',
    ];

    public function index(Request $request, AuthenticatedAccess $access, ReportQuery $report): JsonResponse
    {
        $this->authorizeDinas($request, $access);
        $filters = $report->filters($request);
        $query = $report->build($filters);
        $totals = DB::query()->fromSub((clone $query)->reorder(), 'report')
            ->selectRaw('COUNT(*) AS total')
            ->selectRaw("SUM(CASE WHEN status = 'persiapan_berangkat' THEN 1 ELSE 0 END) AS persiapan_berangkat")
            ->selectRaw("SUM(CASE WHEN status = 'aktif_bekerja' THEN 1 ELSE 0 END) AS aktif_bekerja")
            ->selectRaw("SUM(CASE WHEN status = 'selesai_kontrak' THEN 1 ELSE 0 END) AS selesai_kontrak")
            ->selectRaw("SUM(CASE WHEN status = 'batal_berangkat' THEN 1 ELSE 0 END) AS batal_berangkat")
            ->selectRaw('SUM(CASE WHEN placement_secured IS NULL OR placement_secured = 0 THEN 1 ELSE 0 END) AS belum_ada_penempatan')
            ->first();

        return response()->json([
            'summary' => $totals,
            'rows' => $query->paginate((int) ($filters['per_page'] ?? 20)),
        ])->header('Cache-Control', 'private, no-store');
    }

    public function export(Request $request, AuthenticatedAccess $access, ReportQuery $report): StreamedResponse
    {
        $this->authorizeDinas($request, $access);
        $query = $report->build($report->filters($request));
        $fileName = 'laporan-alumni-'.now('Asia/Jakarta')->format('Y-m-d').'.csv';

        return response()->streamDownload(function () use ($query): void {
            echo "\xEF\xBB\xBF";
            $output = fopen('php://output', 'wb');
            $this->writeRow($output, self::HEADERS);
            foreach ($query->cursor() as $row) {
                $status = match ($row->status) {
                    'persiapan_berangkat' => 'Persiapan berangkat',
                    'aktif_bekerja' => 'Aktif bekerja',
                    'selesai_kontrak' => 'Selesai kontrak',
                    'batal_berangkat' => 'Batal berangkat',
                    default => 'Belum dicatat',
                };
                $placement = $row->placement_secured === null ? 'Status penempatan belum tercatat'
                    : ($row->placement_secured ? 'Sudah ada penempatan' : 'Belum ada penempatan');
                $this->writeRow($output, [
                    $row->full_name, $row->school_name, $row->graduation_year, $row->major,
                    $row->destination_country, $status, $placement, $row->placement_provider_name,
                    $row->work_sector, $row->company_name, $this->date($row->planned_departure),
                    $this->date($row->actual_departure), $this->date($row->employment_start),
                    $this->date($row->contract_end_date),
                ]);
            }
            fclose($output);
        }, $fileName, [
            'Content-Type' => 'text/csv; charset=utf-8',
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    private function writeRow($output, array $cells): void
    {
        $safe = array_map(function ($value): string {
            $text = (string) ($value ?? '');

            return preg_match('/^[\s\x{FEFF}]*[=+\-@]|^[\t\r\n]/u', $text) ? "'".$text : $text;
        }, $cells);
        fputcsv($output, $safe, ';', '"', '', "\r\n");
    }

    private function date(?string $value): string
    {
        if (! $value) {
            return '';
        }

        return substr($value, 8, 2).'/'.substr($value, 5, 2).'/'.substr($value, 0, 4);
    }

    private function authorizeDinas(Request $request, AuthenticatedAccess $access): void
    {
        $user = $request->user();
        abort_unless($user instanceof User, 401);
        $identity = $access->forUser($user);
        abort_unless($identity && in_array($identity['role'], ['admin_dinas', 'viewer_dinas'], true), 403);
    }
}
