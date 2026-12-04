<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light">
    <meta name="supported-color-schemes" content="light">
    <title>{{ $title }} — Alumni Mendunia SMK</title>
    <style>
        @media only screen and (max-width: 620px) {
            .email-shell {
                padding: 20px 12px !important;
            }

            .email-header,
            .email-body,
            .email-footer {
                padding-left: 24px !important;
                padding-right: 24px !important;
            }

            .email-title {
                font-size: 24px !important;
                line-height: 31px !important;
            }

            .email-button-cell,
            .email-button {
                display: block !important;
                width: 100% !important;
                box-sizing: border-box !important;
                text-align: center !important;
            }
        }
    </style>
</head>
<body style="margin:0;padding:0;background-color:#F4F7FA;color:#17324D;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;line-height:1px;font-size:1px;">
        {{ $previewText }}
    </div>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse;background-color:#F4F7FA;">
        <tr>
            <td class="email-shell" align="center" style="padding:36px 16px;">
                <table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;border:1px solid #DCE4EC;border-radius:12px;border-collapse:separate;overflow:hidden;background-color:#FFFFFF;">
                    <tr>
                        <td class="email-header" bgcolor="#173653" style="padding:28px 32px;background-color:#173653;">
                            <p style="margin:0;font-size:20px;line-height:28px;font-weight:700;color:#FFFFFF;">Alumni Mendunia SMK</p>
                            <p style="margin:5px 0 0;font-size:13px;line-height:20px;font-weight:400;color:#FFFFFF;">Dinas Pendidikan Provinsi DKI Jakarta</p>
                        </td>
                    </tr>
                    <tr>
                        <td class="email-body" style="padding:36px 32px 32px;background-color:#FFFFFF;">
                            <p style="margin:0 0 14px;font-size:12px;line-height:18px;font-weight:700;letter-spacing:0.05em;color:#007B82;">{{ $eyebrow }}</p>
                            <h1 class="email-title" style="margin:0 0 22px;font-size:26px;line-height:34px;font-weight:700;color:#17324D;">{{ $title }}</h1>

                            <p style="margin:0 0 18px;font-size:15px;line-height:24px;font-weight:400;color:#34495E;">Halo,</p>
                            <p style="margin:0 0 18px;font-size:15px;line-height:24px;font-weight:400;color:#34495E;">{{ $introduction }}</p>
                            <p style="margin:0 0 24px;font-size:15px;line-height:24px;font-weight:400;color:#34495E;">{{ $instruction }}</p>

                            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;">
                                <tr>
                                    <td class="email-button-cell" bgcolor="#007B82" style="border-radius:10px;background-color:#007B82;">
                                        <a class="email-button" href="{{ $actionUrl }}" style="display:inline-block;padding:14px 24px;font-size:14px;line-height:20px;font-weight:700;color:#FFFFFF;text-decoration:none;border-radius:10px;">{{ $buttonLabel }}</a>
                                    </td>
                                </tr>
                            </table>

                            <p style="margin:28px 0 10px;font-size:13px;line-height:21px;font-weight:400;color:#607286;">Jika tombol tidak berfungsi, salin tautan berikut ke browser:</p>
                            <p style="margin:0 0 26px;font-size:13px;line-height:21px;font-weight:400;word-break:break-all;">
                                <a href="{{ $actionUrl }}" style="color:#007B82;text-decoration:underline;">{{ $actionUrl }}</a>
                            </p>

                            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:separate;background-color:#F0F4F8;border-radius:10px;">
                                <tr>
                                    <td style="padding:16px;">
                                        <p style="margin:0 0 5px;font-size:13px;line-height:20px;font-weight:700;color:#17324D;">Bukan Anda yang meminta?</p>
                                        <p style="margin:0;font-size:13px;line-height:21px;font-weight:400;color:#34495E;">{{ $ignoredRequestCopy }}</p>
                                    </td>
                                </tr>
                            </table>

                            <p style="margin:24px 0 0;font-size:12px;line-height:20px;font-weight:400;color:#607286;">Tautan berlaku selama satu jam dan hanya dapat digunakan sekali. Demi keamanan, jangan bagikan tautan ini kepada siapa pun.</p>
                        </td>
                    </tr>
                    <tr>
                        <td class="email-footer" style="padding:22px 32px;border-top:1px solid #DCE4EC;background-color:#FFFFFF;">
                            <p style="margin:0;font-size:12px;line-height:20px;font-weight:400;color:#607286;">Pesan otomatis dari Alumni Mendunia SMK.<br>Mohon tidak membalas email ini.</p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
