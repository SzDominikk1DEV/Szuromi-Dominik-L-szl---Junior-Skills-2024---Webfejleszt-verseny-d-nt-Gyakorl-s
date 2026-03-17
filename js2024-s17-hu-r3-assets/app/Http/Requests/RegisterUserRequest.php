<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class RegisterUserRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            "last_name" => ["required", "min:1", "max:20"],
            "first_name" => ["required", "min:1", "max:20"],
            "email" => ["required", "email","unique:users,email", "min:1", "max:80"],
            "phone" => ["required"],
            "pin" => ["required", "confirmed", "min:4", "max:12"],
            // "pin_confirmation" => ["required", "min:4", "max:12"],
        ];
    }
}
