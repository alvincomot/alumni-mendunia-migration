<?php

namespace App\Http\Controllers;

use App\Http\Requests\ChangePlacementStatusRequest;
use App\Services\PlacementStatusService;
use Illuminate\Http\JsonResponse;

class PlacementStatusController extends Controller
{
    public function update(ChangePlacementStatusRequest $request, string $id, PlacementStatusService $service): JsonResponse
    {
        return response()->json(['data' => $service->change($request->user(), $id, $request->validated())]);
    }
}
