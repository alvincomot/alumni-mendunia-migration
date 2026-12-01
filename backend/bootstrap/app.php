<?php

use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;
use Symfony\Component\HttpKernel\Exception\HttpExceptionInterface;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->statefulApi();
        $middleware->redirectGuestsTo(fn (Request $request): string => '/auth/login');
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson(),
        );

        $exceptions->render(function (AuthenticationException $exception, Request $request) {
            if (! $request->is('api/*') && ! $request->expectsJson()) {
                return null;
            }

            return response()->json([
                'message' => 'Sesi Anda telah berakhir. Silakan masuk kembali.',
            ], 401);
        });

        $exceptions->render(function (AuthorizationException $exception, Request $request) {
            if (! $request->is('api/*') && ! $request->expectsJson()) {
                return null;
            }

            return response()->json([
                'message' => 'Anda tidak memiliki izin untuk melakukan tindakan ini.',
            ], 403);
        });

        $exceptions->render(function (HttpExceptionInterface $exception, Request $request) {
            if (! $request->is('api/*') && ! $request->expectsJson()) {
                return null;
            }

            $status = $exception->getStatusCode();
            $messages = [
                400 => 'Permintaan tidak valid. Periksa data lalu coba kembali.',
                403 => 'Anda tidak memiliki izin untuk melakukan tindakan ini.',
                404 => 'Data yang diminta tidak ditemukan.',
                405 => 'Tindakan ini tidak tersedia.',
                408 => 'Permintaan membutuhkan waktu terlalu lama. Coba kembali.',
                409 => 'Data sudah berubah. Muat ulang lalu coba kembali.',
                413 => 'Data yang dikirim terlalu besar.',
                415 => 'Format data tidak didukung.',
                419 => 'Sesi keamanan telah berakhir. Muat ulang halaman lalu coba kembali.',
                422 => 'Data yang dimasukkan belum valid. Periksa kolom yang ditandai.',
                429 => 'Terlalu banyak permintaan. Tunggu sebentar lalu coba kembali.',
            ];

            if (! isset($messages[$status])) {
                return null;
            }

            $customMessage = trim($exception->getMessage());
            $genericMessages = [
                '',
                'bad request',
                'conflict',
                'csrf token mismatch.',
                'forbidden',
                'method not allowed',
                'not found',
                'page expired',
                'request entity too large',
                'this action is unauthorized.',
                'too many attempts.',
                'too many requests',
                'unprocessable content',
                'unprocessable entity',
                'unsupported media type',
            ];

            if (! in_array(mb_strtolower($customMessage), $genericMessages, true)
                && ! ($status === 404 && str_starts_with($customMessage, 'The route '))) {
                return null;
            }

            return response()->json([
                'message' => $messages[$status],
            ], $status, $exception->getHeaders());
        });
    })->create();
