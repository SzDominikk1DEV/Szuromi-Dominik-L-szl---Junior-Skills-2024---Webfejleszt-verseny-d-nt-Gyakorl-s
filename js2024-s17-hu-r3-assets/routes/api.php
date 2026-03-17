<?php

use App\Http\Controllers\LocationController;
use App\Http\Controllers\MachineController;
use App\Http\Controllers\UserController;
use App\Http\Middleware\JsonMiddleware;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "api" middleware group. Make something great!
|
*/

Route::group(['middleware' => JsonMiddleware::class], function () {
    Route::apiResource("locations",LocationController::class)->only("index","show");
    Route::get("/locations/{location_id}/machines",[LocationController::class, "machines"]);
    Route::get("/users",[UserController::class, "index"]);
    Route::post("/users/register",[UserController::class, "register"]);
    Route::post("/machines/{machine_id}/start",[MachineController::class, "start"]);
});

