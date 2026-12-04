<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AccountAccessLink extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $flow,
        public string $actionUrl,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->mailCopy()['subject'],
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.account-access-link',
            text: 'emails.account-access-link-text',
            with: [
                ...$this->mailCopy(),
                'actionUrl' => $this->actionUrl,
            ],
        );
    }

    /**
     * @return array{
     *     subject: string,
     *     previewText: string,
     *     eyebrow: string,
     *     title: string,
     *     introduction: string,
     *     instruction: string,
     *     buttonLabel: string,
     *     ignoredRequestCopy: string
     * }
     */
    private function mailCopy(): array
    {
        return match ($this->flow) {
            'school_activation' => [
                'subject' => 'Tautan akun Sekolah — Alumni Mendunia SMK',
                'previewText' => 'Atur kata sandi untuk mengaktifkan akun sekolah Anda.',
                'eyebrow' => 'AKTIVASI AKUN',
                'title' => 'Atur Kata Sandi Akun Sekolah',
                'introduction' => 'Permintaan aktivasi akun sekolah Alumni Mendunia SMK Anda telah diterima.',
                'instruction' => 'Silakan klik tombol berikut untuk membuat kata sandi akun sekolah.',
                'buttonLabel' => 'Atur Kata Sandi',
                'ignoredRequestCopy' => 'Abaikan email ini. Akun sekolah Anda tidak akan diaktifkan jika proses ini tidak diselesaikan.',
            ],
            'school_recovery' => [
                'subject' => 'Tautan akun Sekolah — Alumni Mendunia SMK',
                'previewText' => 'Atur ulang kata sandi akun sekolah Anda.',
                'eyebrow' => 'PEMULIHAN AKUN',
                'title' => 'Atur Ulang Kata Sandi',
                'introduction' => 'Kami menerima permintaan untuk mengatur ulang kata sandi akun Alumni Mendunia SMK Anda.',
                'instruction' => 'Silakan klik tombol berikut untuk membuat kata sandi baru.',
                'buttonLabel' => 'Atur Ulang Kata Sandi',
                'ignoredRequestCopy' => 'Abaikan email ini. Kata sandi Anda tidak akan berubah jika proses pemulihan tidak diselesaikan.',
            ],
            'dinas_invite' => [
                'subject' => 'Tautan akun Dinas — Alumni Mendunia SMK',
                'previewText' => 'Aktifkan akun Dinas Pendidikan Anda.',
                'eyebrow' => 'UNDANGAN AKUN',
                'title' => 'Aktifkan Akun Dinas',
                'introduction' => 'Anda menerima undangan untuk mengakses Alumni Mendunia SMK sebagai pengguna Dinas Pendidikan.',
                'instruction' => 'Silakan klik tombol berikut untuk membuat kata sandi akun Anda.',
                'buttonLabel' => 'Aktifkan Akun',
                'ignoredRequestCopy' => 'Abaikan email ini. Akun Anda tidak akan diaktifkan jika proses ini tidak diselesaikan.',
            ],
            'dinas_recovery' => [
                'subject' => 'Tautan akun Dinas — Alumni Mendunia SMK',
                'previewText' => 'Atur ulang kata sandi akun Dinas Pendidikan Anda.',
                'eyebrow' => 'PEMULIHAN AKUN',
                'title' => 'Atur Ulang Kata Sandi',
                'introduction' => 'Kami menerima permintaan untuk mengatur ulang kata sandi akun Alumni Mendunia SMK Anda.',
                'instruction' => 'Silakan klik tombol berikut untuk membuat kata sandi baru.',
                'buttonLabel' => 'Atur Ulang Kata Sandi',
                'ignoredRequestCopy' => 'Abaikan email ini. Kata sandi Anda tidak akan berubah jika proses pemulihan tidak diselesaikan.',
            ],
        };
    }
}
