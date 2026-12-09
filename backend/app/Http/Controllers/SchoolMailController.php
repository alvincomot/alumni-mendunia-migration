<?php

namespace App\Http\Controllers;

use App\Services\SchoolMailService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SchoolMailController extends Controller
{
    public function requestActivation(Request $request, SchoolMailService $service): JsonResponse
    {
        $data = $request->validate([
            'npsn' => ['required', 'string', 'regex:/^[0-9]{8}$/D'],
            'email' => ['required', 'email', 'max:254'],
        ]);

        return $this->result($service->request($data['npsn'], mb_strtolower(trim($data['email'])), 'school_activation'));
    }

    public function requestRecovery(Request $request, SchoolMailService $service): JsonResponse
    {
        $data = $request->validate(['npsn' => ['required', 'string', 'regex:/^[0-9]{8}$/D']]);

        return $this->result($service->request($data['npsn'], null, 'school_recovery'));
    }

    public function redeem(Request $request, SchoolMailService $service): JsonResponse
    {
        $data = $request->validate([
            'npsn' => ['required', 'string', 'regex:/^[0-9]{8}$/D'],
            'flow' => ['required', Rule::in(['school_activation', 'school_recovery'])],
            'token' => ['required', 'string', 'regex:/^[a-f0-9]{64}$/D'],
            'password' => ['required', 'string', 'min:8', 'max:128', 'confirmed'],
        ]);

        return $this->result($service->redeem($data['npsn'], $data['token'], $data['password'], $data['flow']));
    }

    private function result(array $result): JsonResponse
    {
        $status = $result['status'];
        unset($result['status']);

        return response()->json($result, $status)
            ->header('Cache-Control', 'private, no-store');
    }
}
