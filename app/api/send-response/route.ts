import { NextResponse } from 'next/server'
import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,  // Use SSL
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_APP_PASSWORD
  }
})

const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))

const row = (label: string, value: string) => `
  <tr>
    <td style="padding:10px 0;color:#be185d;font-size:14px;width:110px;vertical-align:top">${label}</td>
    <td style="padding:10px 0;color:#831843;font-size:16px;font-weight:bold">${value}</td>
  </tr>`

const confirmationHtml = (data: { date?: string; food?: string[]; movie?: string; excitement?: number }) => `
<div style="background:#fdf2f8;padding:32px 16px;font-family:Georgia,'Times New Roman',serif">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:24px;padding:32px;border:2px solid #fbcfe8;text-align:center">
    <div style="font-size:48px;line-height:1">💕</div>
    <h1 style="color:#db2777;font-size:34px;margin:12px 0 4px">It&#39;s a date, my love!</h1>
    <p style="color:#be185d;font-size:16px;margin:0 0 20px">I can&#39;t wait to see you:</p>
    <div style="display:inline-block;background:#fce7f3;border:1px solid #fbcfe8;border-radius:16px;padding:14px 24px;color:#9d174d;font-size:22px;font-weight:bold;margin-bottom:24px">${esc(data.date)}</div>
    <table style="width:100%;border-collapse:collapse;text-align:left;border-top:1px dashed #fbcfe8">
      ${row('On the menu', esc((data.food || []).join(', ')))}
      ${row('And then', esc(data.movie))}
      ${row('Excitement', esc(data.excitement) + '%')}
    </table>
    <div style="font-size:40px;margin-top:20px">❤️</div>
  </div>
</div>`

export async function POST(request: Request) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_APP_PASSWORD) {
    console.error('Missing email credentials');
    return NextResponse.json({ success: false, error: 'Missing email configuration' }, { status: 500 });
  }

  try {
    const data = await request.json()
    
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: process.env.EMAIL_USER,
      subject: '💕 New Date Response!',
      html: `
        <h1>He responded!</h1>
        <p>When: ${esc(data.date)}</p>
        <p>Food: ${esc((data.food || []).join(', '))}</p>
        <p>Watch: ${esc(data.movie)}</p>
        <p>Excitement: ${esc(data.excitement)}/100</p>
      `,
      attachments: [{
        filename: `date-response-${new Date().toISOString()}.json`,
        content: JSON.stringify(data, null, 2),
        contentType: 'application/json'
      }]
    })

    // Confirmation email for the guest (only sent if GUEST_EMAIL is set in Vercel)
    if (process.env.GUEST_EMAIL) {
      await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: process.env.GUEST_EMAIL,
        subject: "IT'S A DATE! IT'S A DATE! IT'S A DATE! IT'S A DATE!",
        html: confirmationHtml(data),
      })
    }
    
    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    console.error('Failed to send email:', error)
    if (error instanceof Error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }
    return NextResponse.json({ success: false, error: 'An unknown error occurred' }, { status: 500 })
  }
}
