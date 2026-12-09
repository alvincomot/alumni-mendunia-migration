<?php

use App\Http\Controllers\ActiveStudentController;
use App\Http\Controllers\AlumniController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DinasAccountController;
use App\Http\Controllers\PlacementStatusController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\SchoolController;
use App\Http\Controllers\SchoolMailController;
use App\Http\Controllers\SystemMonitoringController;
use App\Http\Controllers\UserManagementController;
use App\Http\Middleware\RequireBrowserSession;
use Illuminate\Support\Facades\Route;

Route::post('/auth/schools/resolve', [AuthController::class, 'resolveSchool'])
    ->middleware('throttle:school-lookup');

Route::post('/auth/login', [AuthController::class, 'login'])
    ->middleware('throttle:auth-login');

Route::post('/auth/schools/activation', [SchoolMailController::class, 'requestActivation'])
    ->middleware('throttle:school-mail');
Route::post('/auth/schools/recovery', [SchoolMailController::class, 'requestRecovery'])
    ->middleware('throttle:school-mail');
Route::post('/auth/schools/redeem', [SchoolMailController::class, 'redeem'])
    ->middleware('throttle:school-mail');
Route::post('/auth/dinas/recovery', [DinasAccountController::class, 'requestRecovery'])
    ->middleware('throttle:school-mail');
Route::post('/auth/dinas/redeem', [DinasAccountController::class, 'redeem'])
    ->middleware('throttle:school-mail');

Route::middleware(['auth:sanctum', RequireBrowserSession::class])->group(function (): void {
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::get('/dashboard', [DashboardController::class, 'show']);
    Route::post('/auth/update-password', [AuthController::class, 'updatePassword'])
        ->middleware('throttle:auth-login');
    Route::post('/auth/logout', [AuthController::class, 'logout']);
    Route::post('/auth/dinas/invite', [DinasAccountController::class, 'invite']);
    Route::get('/alumni', [AlumniController::class, 'index']);
    Route::get('/alumni/{id}', [AlumniController::class, 'show']);
    Route::post('/alumni', [AlumniController::class, 'store']);
    Route::put('/alumni/{id}', [AlumniController::class, 'update']);
    Route::post('/alumni/{id}/placements', [AlumniController::class, 'addPlacement']);
    Route::get('/active-students', [ActiveStudentController::class, 'index']);
    Route::get('/active-students/{id}', [ActiveStudentController::class, 'show']);
    Route::post('/active-students', [ActiveStudentController::class, 'store']);
    Route::put('/active-students/{id}', [ActiveStudentController::class, 'update']);
    Route::patch('/active-students/{id}/finish-training', [ActiveStudentController::class, 'finishTraining']);
    Route::delete('/active-students/{id}', [ActiveStudentController::class, 'destroy']);
    Route::patch('/placements/{id}/status', [PlacementStatusController::class, 'update']);
    Route::put('/placements/{id}', [AlumniController::class, 'updatePlacement']);
    Route::get('/schools', [SchoolController::class, 'index']);
    Route::get('/schools/{id}', [SchoolController::class, 'show']);
    Route::post('/schools', [SchoolController::class, 'store']);
    Route::put('/schools/{id}', [SchoolController::class, 'update']);
    Route::patch('/schools/{id}/status', [SchoolController::class, 'updateStatus']);
    Route::patch('/schools/{id}/account-status', [SchoolController::class, 'updateAccountStatus']);
    Route::get('/reports', [ReportController::class, 'index']);
    Route::get('/reports/export', [ReportController::class, 'export']);
    Route::get('/users', [UserManagementController::class, 'index']);
    Route::put('/users/{id}', [UserManagementController::class, 'update']);
    Route::get('/monitoring', [SystemMonitoringController::class, 'summary']);
    Route::get('/audit-logs', [SystemMonitoringController::class, 'audit']);
    Route::post('/monitoring/pageview', [SystemMonitoringController::class, 'pageview'])
        ->middleware('throttle:60,1');
});
