export default function PageIntro({ eyebrow, title, detail }) {
  return <div className="page-intro"><p className="eyebrow">{eyebrow}</p><h2>{title}</h2><p className="muted">{detail}</p></div>
}
