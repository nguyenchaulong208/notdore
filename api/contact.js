export async function onRequestPost({ request, env }) {
  try {
    const type = request.headers.get("content-type") || "";
    const data = type.includes("application/json")
      ? await request.json()
      : Object.fromEntries(await request.formData());

    const name = String(data.name || "").trim();
    const email = String(data.email || "").trim();
    const message = String(data.message || "").trim();

    if (!name || !email || !message) {
      return Response.json({ error: "Vui lòng nhập đủ thông tin" }, { status: 400 });
    }
    if (name.length > 100 || email.length > 200 || message.length > 5000) {
      return Response.json({ error: "Nội dung quá dài" }, { status: 400 });
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.CONTACT_FROM || "NotDore <onboarding@resend.dev>",
        to: [env.CONTACT_TO],
        reply_to: email,
        subject: `[NotDore] Liên hệ từ ${name}`,
        text: `Họ tên: ${name}\nEmail: ${email}\n\n${message}`,
      }),
    });

    if (!res.ok) {
      console.error(await res.text());
      return Response.json({ error: "Không gửi được email" }, { status: 502 });
    }
    return Response.json({ success: true });
  } catch (err) {
    console.error(err);
    return Response.json({ error: "Lỗi máy chủ" }, { status: 500 });
  }
}