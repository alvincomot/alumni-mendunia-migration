<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        RateLimiter::for('auth-login', fn (Request $request) => Limit::perMinutes(5, 10)->by($request->ip() ?? 'unknown')
        );

        RateLimiter::for('school-lookup', fn (Request $request) => Limit::perMinute(30)->by($request->ip() ?? 'unknown')
        );

        RateLimiter::for('school-mail', fn (Request $request) => Limit::perMinutes(5, 12)->by($request->ip() ?? 'unknown')
        );
    }
}
