// Vườn tập trung ⇄ AI Duo: shows a running research session and mirrors it onto the linked Max Note task.
// Only does anything when the page is served by duo-server (http://127.0.0.1:8787); on the static site the panel stays hidden.
// AI time is never added to the user's own focus minutes.
(() => {
  const box = document.getElementById('ai-work'), asked = new URLSearchParams(location.search).has('ai')
  if (!box || !window.Duo || !window.MaxNote) return
  const { NAMES } = Duo
  const REASON = { done: 'hai AI cùng báo xong', rounds: 'hết số vòng', timeout: 'hết giờ', quota: 'cả hai hết quota', blocked: 'AI cần bạn quyết định', stopped: 'bạn đã dừng', errors: 'lỗi liên tiếp', error: 'lỗi hệ thống' }
  const post = async (path, body = {}) => {
    const r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
    const d = await r.json().catch(() => ({}))
    if (!r.ok) throw new Error(d.error || 'server lỗi')
    return d
  }
  const line = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e }
  const hm = ms => `${Math.floor(ms / 3600e3)}g ${String(Math.floor(ms % 3600e3 / 60e3)).padStart(2, '0')}p`

  async function tick() {
    let s
    try { s = await post('/research/status') } catch { box.hidden = true; return }
    const r = s.run
    let msg = ''
    try { Duo.syncNote(r, { N: MaxNote, storage: localStorage, backup: raw => Duo.saveFile('max-note-backup-truoc-duo-' + new Date().toISOString().slice(0, 10) + '.json', raw) }) }
    catch (e) { msg = 'Không cập nhật được ghi chú Max Note: ' + e.message }
    if (!r || !(s.running || asked)) { box.hidden = true; return }
    const task = r.taskId && MaxNote.load(localStorage.getItem('max-note-mvp-v1')).tasks.find(t => t.id === r.taskId)
    const paused = Object.entries(r.paused).filter(([, v]) => v).map(([w, v]) => `${NAMES[w]} tạm dừng (${v})`)
    const parts = [
      line('h2', s.running ? '🔬 AI đang nghiên cứu' : r.status === 'interrupted' ? '🟠 Phiên AI bị gián đoạn' : '⚪ Phiên AI đã dừng: ' + (REASON[r.reason] || r.reason)),
      line('p', `Vòng ${r.round}/${r.rounds}` + (s.running ? ` · ${r.working ? NAMES[r.working] + ' đang làm' : 'đang kiểm thử, chuyển lượt'} · còn ${hm(r.leftMs)}` : ''), 'big'),
      line('p', 'Kiểm thử: ' + (r.tests || '—')),
      paused.length && line('p', paused.join(' · ')),
      r.last?.next && line('p', 'Bước tiếp: ' + r.last.next.slice(0, 240)),
      line('p', task ? `Ghi vào task: ${task.title}` : 'Chưa gắn task Max Note (chọn ở thư mục Duo).', 'muted'),
      msg && line('p', msg, 'warn')
    ].filter(Boolean)
    const foot = document.createElement('footer'), open = line('a', 'Mở Duo')
    open.href = 'duo.html'
    foot.append(open)
    if (s.running) {
      const stop = line('button', 'Dừng phiên'); stop.type = 'button'
      stop.onclick = () => confirm('Dừng phiên nghiên cứu sau vòng đang chạy?') && post('/research/stop').then(tick, e => alert(e.message))
      foot.append(stop)
    }
    box.replaceChildren(...parts, foot); box.hidden = false
  }
  tick(); setInterval(tick, 10000)
})()
