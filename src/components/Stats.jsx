export default function Stats({ stats }) {
  return (
    <section className="stats">
      {stats.map((s) => (
        <div className="stat" key={s.lbl}>
          <div className="ico">{s.ico}</div>
          <div className="num">{s.num}</div>
          <div className="lbl">{s.lbl}</div>
        </div>
      ))}
    </section>
  )
}
