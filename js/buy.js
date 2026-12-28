// آدرس Web App گوگل را اینجا بگذارید
const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbxQJOFau03HLpGAjbVvyvig7xCzyJRv2nIWNNrzj8An3S9_JnMmBYGesyvY1IUsXICR7A/exec";

const f = document.getElementById("f"), msg = document.getElementById("msg"), btn = f.querySelector("button");
const latin = s => s.replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
const say = (text, bad) => { msg.textContent = text; msg.className = bad ? "bad" : ""; };

f.addEventListener("submit", async e => {
  e.preventDefault();
  const data = new URLSearchParams(new FormData(f));
  for (const [k, v] of [...data]) data.set(k, v.trim());
  data.set("name", `${data.get("first")} ${data.get("last")}`);
  data.delete("first"); data.delete("last");
  for (const k of ["phone", "zip"]) data.set(k, latin(data.get(k)).replace(/[\s-]/g, ""));
  if (!/^09\d{9}$/.test(data.get("phone"))) return say("شماره موبایل باید ۱۱ رقم باشد و با ۰۹ شروع شود.", true);
  if (!/^\d{10}$/.test(data.get("zip"))) return say("کد پستی باید دقیقاً ۱۰ رقم باشد.", true);
  if (!SCRIPT_URL) return say("فرم هنوز به Google Sheets وصل نیست؛ سفارش ذخیره نشد.", true);
  btn.disabled = true; say("در حال ثبت…");
try {
  const url = SCRIPT_URL + "?" + data.toString();
  await fetch(url, { method: "GET", mode: "no-cors" });

  f.reset();
  say("سفارش شما ثبت شد.");
} catch (error) {
  console.error(error);
  say("سفارش ثبت نشد. اینترنت را بررسی کنید و دوباره بزنید.", true);
}


  btn.disabled = false;
});
