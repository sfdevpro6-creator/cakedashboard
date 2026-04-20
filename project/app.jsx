/* global React, ReactDOM */
const { useState, useEffect, useMemo, useRef } = React;

// ---------- helpers ----------
const fmtMoney = (n) => {
  if (n == null) return "—";
  if (n >= 1_000_000) return "$" + (n / 1_000_000).toFixed(n >= 10_000_000 ? 1 : 2) + "M";
  if (n >= 1_000) return "$" + (n / 1_000).toFixed(0) + "K";
  return "$" + Math.round(n).toLocaleString();
};
const fmtMoneyFull = (n) => "$" + Math.round(n).toLocaleString();
const initials = (name) => name.split(" ").map(w => w[0]).slice(0,2).join("").toUpperCase();
const pct = (a, b) => Math.max(0, Math.min(100, (a / b) * 100));

// Deterministic pseudo-random rank delta based on name + day — stable across renders
const rankDelta = (name, scope) => {
  let h = 0;
  const s = name + scope + new Date().getDate();
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  const v = ((h % 11) + 11) % 11 - 5; // -5..+5
  return v;
};

// ---------- SVG icons ----------
const Crown = () => (
  <svg viewBox="0 0 90 64" width="100%" height="100%" aria-hidden>
    <defs>
      <linearGradient id="crown-g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#A8F4E2" />
        <stop offset="60%" stopColor="#6DEBCE" />
        <stop offset="100%" stopColor="#3EBFA5" />
      </linearGradient>
    </defs>
    <path d="M6 50 L12 18 L30 36 L45 10 L60 36 L78 18 L84 50 Z" fill="url(#crown-g)" stroke="#0A0A0A" strokeWidth="1.5" strokeLinejoin="round" />
    <rect x="6" y="48" width="78" height="10" rx="2" fill="#3EBFA5" stroke="#0A0A0A" strokeWidth="1.5" />
    <circle cx="12" cy="18" r="4" fill="#A8F4E2" stroke="#0A0A0A" strokeWidth="1" />
    <circle cx="45" cy="10" r="5" fill="#A8F4E2" stroke="#0A0A0A" strokeWidth="1" />
    <circle cx="78" cy="18" r="4" fill="#A8F4E2" stroke="#0A0A0A" strokeWidth="1" />
    <circle cx="30" cy="42" r="2" fill="#0A0A0A" />
    <circle cx="60" cy="42" r="2" fill="#0A0A0A" />
    <circle cx="45" cy="44" r="2" fill="#0A0A0A" />
  </svg>
);

const Flame = ({ size = 14 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden>
    <defs>
      <linearGradient id="fl" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFD93D" />
        <stop offset="60%" stopColor="#FF6B35" />
        <stop offset="100%" stopColor="#D93A1A" />
      </linearGradient>
    </defs>
    <path d="M12 2s2 3 2 6c0 1.5-1 2.5-1 2.5s3-1 4 2c1.2 3.5-1.5 9.5-7 9.5-5 0-7.5-4-7-8 .4-3 3-5 3-5s1 2 2 2c0-4 2-6 2-6s1 2 2 3c1-2 0-6 0-6z" fill="url(#fl)" />
  </svg>
);

const ArrowUp = () => <span style={{ display: 'inline-block', transform: 'translateY(-1px)' }}>▲</span>;
const ArrowDown = () => <span style={{ display: 'inline-block', transform: 'translateY(1px)' }}>▼</span>;
const ArrowFlat = () => <span>—</span>;

// ---------- Top bar ----------
function TopBar({ view, setView }) {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <header className="topbar">
      <div className="topbar__brand">
        <img src="assets/cake-logo.png" className="topbar__logo-img" alt="Cake" />
        <div className="topbar__title">
          TPO<br/>
          <small>AE Leaderboard</small>
        </div>
      </div>
      <nav className="topbar__tabs">
        <button className={`topbar__tab ${view==='board'?'is-active':''}`} onClick={()=>setView('board')}>Leaderboard</button>
        <button className={`topbar__tab ${view==='scorecard'?'is-active':''}`} onClick={()=>setView('scorecard')}>My Scorecard</button>
      </nav>
      <div className="topbar__spacer" />
      <div className="topbar__live">Live · Salesforce</div>
      <div className="topbar__clock">
        {time.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })} PT
      </div>
    </header>
  );
}

// ---------- Ticker ----------
function Ticker({ aes }) {
  const sorted = [...aes].sort((a,b) => b.today.subs - a.today.subs);
  const items = [];
  sorted.slice(0, 6).forEach(x => {
    items.push(<span className="ticker__item" key={x.name}><b>{x.name.toUpperCase()}</b> · {x.today.subs} subs · {fmtMoney(x.today.vol)} today</span>);
    items.push(<span className="ticker__sep" key={x.name+'_s'}>◆</span>);
  });
  const topFund = [...aes].sort((a,b) => b.funded.vol - a.funded.vol).slice(0, 3);
  topFund.forEach(x => {
    items.push(<span className="ticker__item" key={x.name+'_f'}>🏆 <b>{x.name.toUpperCase()}</b> · {x.funded.count} funded · {fmtMoney(x.funded.vol)}</span>);
    items.push(<span className="ticker__sep" key={x.name+'_f_s'}>◆</span>);
  });
  // duplicate for seamless loop
  return (
    <div className="ticker">
      <div className="ticker__track">
        {items}{items}
      </div>
    </div>
  );
}

// ---------- Hero ----------
function Hero({ aes, goals }) {
  const sum = (f) => aes.reduce((a,x) => a + f(x), 0);
  const today = sum(x => x.today.subs);
  const todayVol = sum(x => x.today.vol);
  const wtd = sum(x => x.wtd.subs);
  const wtdVol = sum(x => x.wtd.vol);
  const mtd = sum(x => x.mtd.subs);
  const mtdVol = sum(x => x.mtd.vol);
  const funded = sum(x => x.funded.count);
  const fundedVol = sum(x => x.funded.vol);
  const pullThrough = mtd > 0 ? (funded / mtd) * 100 : 0;
  const pacePct = pct(mtdVol, goals.mtdVolGoal);
  const fundedPct = pct(fundedVol, goals.mtdFundedGoal);

  return (
    <section className="hero">
      <div className="hero__title">
        <div className="eyebrow">Live sales floor</div>
        <h1>The race is <em>on.</em></h1>
        <p style={{ color: 'var(--black)', fontWeight: 600 }}>Daily, weekly + MTD submissions and fundings across the AE team · pull-through {pullThrough.toFixed(0)}%</p>
      </div>
      <div className="kpi">
        <div className="kpi__label">Today · Subs</div>
        <div className="kpi__value num">{today}</div>
        <div className="kpi__sub">{fmtMoney(todayVol)} submitted</div>
      </div>
      <div className="kpi">
        <div className="kpi__label">WTD · Subs</div>
        <div className="kpi__value num">{wtd}</div>
        <div className="kpi__sub">{fmtMoney(wtdVol)} this week</div>
      </div>
      <div className="kpi is-accent">
        <div className="kpi__label">MTD · Subs</div>
        <div className="kpi__value num">{fmtMoney(mtdVol)}</div>
        <div className="kpi__sub">{mtd} loans · {pacePct.toFixed(0)}% to {fmtMoney(goals.mtdVolGoal)}</div>
        <div className="kpi__bar"><div className="kpi__bar__fill" style={{ width: pacePct + "%" }} /></div>
      </div>
      <div className="kpi is-accent">
        <div className="kpi__label">MTD · Funded</div>
        <div className="kpi__value num">{fmtMoney(fundedVol)}</div>
        <div className="kpi__sub">{funded} funded · {fundedPct.toFixed(0)}% to {fmtMoney(goals.mtdFundedGoal)}</div>
        <div className="kpi__bar"><div className="kpi__bar__fill" style={{ width: fundedPct + "%" }} /></div>
      </div>
    </section>
  );
}

// ---------- Podium ----------
function Podium({ aes, mode, meName, rankBy }) {
  const getVal = (x) => {
    const metric = rankBy === 'count'
      ? { today: x.today.subs, wtd: x.wtd.subs, mtd: x.mtd.subs, funded: x.funded.count }
      : { today: x.today.vol,  wtd: x.wtd.vol,  mtd: x.mtd.vol,  funded: x.funded.vol };
    return metric[mode];
  };
  const getVol = (x) => ({ today: x.today.vol, wtd: x.wtd.vol, mtd: x.mtd.vol, funded: x.funded.vol })[mode];
  const getCount = (x) => ({ today: x.today.subs, wtd: x.wtd.subs, mtd: x.mtd.subs, funded: x.funded.count })[mode];

  const sorted = useMemo(() => [...aes].sort((a,b) => getVal(b) - getVal(a)), [aes, mode, rankBy]);
  const top3 = sorted.slice(0, 3);
  const order = [top3[1], top3[0], top3[2]].filter(Boolean);
  const ranks = [2, 1, 3];
  const modeLabel = { today: "Today's leaders", wtd: "Week to date", mtd: "MTD submitted", funded: "MTD funded" }[mode] || "MTD funded";

  return (
    <section className="podium-section">
      <div className="podium-section__head">
        <div className="podium-section__title">Top 3 · {modeLabel}</div>
        <div style={{ fontSize: 11, color: 'var(--black)', fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
          Ranked by {rankBy === 'count' ? 'loan count' : '$ volume'}
        </div>
      </div>
      <div className="podium">
        {order.map((x, i) => {
          const rank = ranks[i];
          if (!x) return <div key={i} />;
          const delta = rankDelta(x.name, mode);
          return (
            <div key={x.name} className={`podium__card podium__card--${rank}`}>
              <div className="podium__rank-bg num">{rank}</div>
              {rank === 1 && <div className="podium__crown"><Crown /></div>}
              {rank !== 1 && <div className={`podium__medal podium__medal--${rank}`}>{rank}</div>}
              <div className="podium__content">
                <div className="podium__avatar">{initials(x.name)}</div>
                <div className="podium__region">Account Executive</div>
                <div className="podium__name">{x.name}</div>
                <div className="podium__stat">
                  <span className="podium__stat__num num">
                    {rankBy === 'count' ? getCount(x) : fmtMoney(getVol(x))}
                  </span>
                  <span className="podium__stat__unit">
                    {rankBy === 'count' ? `${fmtMoney(getVol(x))}` : `${getCount(x)} loans`}
                  </span>
                </div>
                <div className="podium__badges">
                  {x.streak >= 5 && (
                    <span className="hype hype--fire"><Flame /> {x.streak}-day streak</span>
                  )}
                  {x.streak < 5 && x.streak > 0 && (
                    <span className="hype hype--mint">{x.streak}d streak</span>
                  )}
                  {delta > 0 && <span className="hype hype--up"><ArrowUp /> {delta} today</span>}
                  {delta < 0 && <span className="hype hype--down"><ArrowDown /> {Math.abs(delta)} today</span>}
                  {delta === 0 && <span className="hype"><ArrowFlat /> even</span>}
                  {x.name === meName && <span className="hype hype--mint">YOU</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ---------- Board ----------
function Board({ title, chip, featured, rows, countKey, volKey, totalCount, totalVol, meName, volAccent, goalKey }) {
  const topVol = rows[0]?.[volKey] || 1;
  return (
    <div className="board">
      <div className="board__head">
        <div className="board__head__title">{title}</div>
        <div className="board__head__chip">{chip}</div>
      </div>
      <div className="board__total">
        <div className="board__total__label">Team Total</div>
        <div>
          <span className="board__total__value num">{totalCount}</span>
          <span className="board__total__vol">{fmtMoney(totalVol)}</span>
        </div>
      </div>
      <ol className="board__list">
        {rows.map((r, i) => {
          const rank = i + 1;
          const delta = rankDelta(r.name, title);
          const goalPct = r.goal ? pct(r[volKey], r.goal) : null;
          return (
            <li key={r.name} className={`row is-${rank} ${r.name===meName?'is-you':''}`} title={`${r.name} · ${fmtMoneyFull(r[volKey])}`}>
              <div className={`row__rank num ${rank<=3?'is-'+rank:''}`}>
                {rank === 1 ? '1' : rank}
              </div>
              <div className="row__avatar">{initials(r.name)}</div>
              <div className="row__name">
                {r.name}
              </div>
              <div className="row__count num">{r[countKey]}</div>
              <div className={`row__vol num ${volAccent?'is-accent':''}`}>{fmtMoney(r[volKey])}</div>
              <div className={`row__delta ${delta>0?'is-up':delta<0?'is-down':'is-flat'}`}>
                {delta > 0 ? <ArrowUp /> : delta < 0 ? <ArrowDown /> : <ArrowFlat />}
              </div>
              {goalPct != null && (
                <div className="row__progress">
                  <div className="row__progress__fill" style={{ width: goalPct + '%' }} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// ---------- Boards ----------
function Boards({ aes, meName, isTv }) {
  const today = [...aes].filter(x=>x.today.subs>0).sort((a,b)=>b.today.subs-a.today.subs || b.today.vol-a.today.vol)
    .map(x => ({ name: x.name, region: x.region, subs: x.today.subs, vol: x.today.vol }));
  const wtd = [...aes].filter(x=>x.wtd.subs>0).sort((a,b)=>b.wtd.subs-a.wtd.subs || b.wtd.vol-a.wtd.vol)
    .map(x => ({ name: x.name, region: x.region, subs: x.wtd.subs, vol: x.wtd.vol }));
  const mtd = [...aes].filter(x=>x.mtd.subs>0).sort((a,b)=>b.mtd.subs-a.mtd.subs || b.mtd.vol-a.mtd.vol)
    .map(x => ({ name: x.name, region: x.region, subs: x.mtd.subs, vol: x.mtd.vol, goal: x.goal }));
  const funded = [...aes].filter(x=>x.funded.count>0).sort((a,b)=>b.funded.vol-a.funded.vol || b.funded.count-a.funded.count)
    .map(x => ({ name: x.name, region: x.region, count: x.funded.count, vol: x.funded.vol, goal: x.goal * 0.6 }));

  const sum = (arr, k) => arr.reduce((a,x)=>a+x[k],0);

  return (
    <section className="boards">
      <Board title="TODAY" chip="Submissions" rows={today} countKey="subs" volKey="vol" totalCount={sum(today,'subs')} totalVol={sum(today,'vol')} meName={meName} />
      <Board title="WTD" chip="Submissions" rows={wtd} countKey="subs" volKey="vol" totalCount={sum(wtd,'subs')} totalVol={sum(wtd,'vol')} meName={meName} />
      <Board title="MTD" chip="Submissions" rows={mtd} countKey="subs" volKey="vol" totalCount={sum(mtd,'subs')} totalVol={sum(mtd,'vol')} meName={meName} />
      <Board title="MTD FUNDED" chip="Closed" featured rows={funded} countKey="count" volKey="vol" totalCount={sum(funded,'count')} totalVol={sum(funded,'vol')} meName={meName} volAccent />
    </section>
  );
}

// ---------- Scorecard ----------
function Scorecard({ aes, meName, goals }) {
  const me = aes.find(x => x.name === meName) || aes[0];
  const sorted = [...aes].sort((a,b) => b.funded.vol - a.funded.vol);
  const rank = sorted.findIndex(x => x.name === me.name) + 1;
  const mtdSorted = [...aes].sort((a,b) => b.mtd.vol - a.mtd.vol);
  const mtdRank = mtdSorted.findIndex(x => x.name === me.name) + 1;

  const weekDays = ['Mon','Tue','Wed','Thu','Fri','Sat'];
  const maxDay = Math.max(...me.wtd.days, 1);
  const todayIdx = new Date().getDay() === 0 ? 5 : Math.min(new Date().getDay() - 1, 5);

  const goalPct = pct(me.mtd.vol, me.goal);
  const fundedPct = pct(me.funded.vol, me.goal * 0.6);
  const pullThrough = me.mtd.subs > 0 ? (me.funded.count / me.mtd.subs) * 100 : 0;
  const delta = rankDelta(me.name, 'funded');
  const day = new Date().getDate();
  const paceVol = me.mtd.vol * 30 / day;
  const paceFunded = me.funded.vol * 30 / day;

  return (
    <section className="scorecard view">
      <div className="sc-card sc-hero">
        <div className="sc-hero__row">
          <div className="sc-hero__avatar">{initials(me.name)}</div>
          <div>
            <div className="sc-hero__meta">Account Executive · Cake TPO</div>
            <div className="sc-hero__name">{me.name}</div>
            <div style={{ display:'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              {me.streak >= 5 && <span className="hype hype--fire"><Flame /> {me.streak}-day streak</span>}
              {me.streak < 5 && me.streak > 0 && <span className="hype hype--mint">{me.streak}d streak</span>}
              {delta > 0 && <span className="hype hype--up"><ArrowUp /> {delta} today</span>}
              {delta < 0 && <span className="hype hype--down"><ArrowDown /> {Math.abs(delta)} today</span>}
              <span className="hype">{me.funded.count} funded MTD</span>
              <span className="hype">{pullThrough.toFixed(0)}% pull-through</span>
            </div>
          </div>
          <div className="sc-hero__rank">
            <div className="sc-hero__rank__label">Rank · MTD Funded</div>
            <div className="sc-hero__rank__num num">{rank}</div>
            <div className="sc-hero__rank__label" style={{ marginTop: 4, color: 'rgba(255,255,255,0.4)' }}>of {aes.length} · MTD Sub #{mtdRank}</div>
          </div>
        </div>
      </div>

      <div className="sc-card sc-metric kpi" style={{ padding: 18 }}>
        <div className="kpi__label">Today</div>
        <div className="kpi__value num">{me.today.subs}</div>
        <div className="kpi__sub">{fmtMoney(me.today.vol)} subbed</div>
      </div>
      <div className="sc-card sc-metric kpi" style={{ padding: 18 }}>
        <div className="kpi__label">Week to Date</div>
        <div className="kpi__value num">{me.wtd.subs}</div>
        <div className="kpi__sub">{fmtMoney(me.wtd.vol)} subbed</div>
      </div>
      <div className="sc-card sc-metric kpi is-accent" style={{ padding: 18 }}>
        <div className="kpi__label">MTD Submitted</div>
        <div className="kpi__value num">{fmtMoney(me.mtd.vol)}</div>
        <div className="kpi__sub">{me.mtd.subs} loans</div>
      </div>
      <div className="sc-card sc-metric kpi is-accent" style={{ padding: 18 }}>
        <div className="kpi__label">MTD Funded</div>
        <div className="kpi__value num">{fmtMoney(me.funded.vol)}</div>
        <div className="kpi__sub">{me.funded.count} funded</div>
      </div>

      <div className="sc-card sc-half">
        <h3>Your week <span className="eyebrow">Submissions by day</span></h3>
        <div className="bars">
          {me.wtd.days.map((v, i) => (
            <div key={i} className={`bar ${i===todayIdx?'is-today':''}`}>
              <div className="bar__fill" data-val={v} style={{ height: (v/maxDay)*92 + '%' }} />
              <div className="bar__label">{weekDays[i]}</div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 18, fontSize: 13, color: 'var(--text-muted)' }}>
          {me.wtd.subs} submissions · {fmtMoney(me.wtd.vol)} · {me.wtd.days[todayIdx] || 0} today
        </div>
      </div>

      <div className="sc-card sc-half">
        <h3>Goal pacing <span className="eyebrow">{goalPct.toFixed(0)}% of MTD goal</span></h3>
        <div className="goal">
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase' }}>Submitted volume</div>
            <div className="goal__bar"><div className="goal__bar__fill" style={{ width: goalPct + '%' }} /></div>
            <div className="goal__legend">
              <span><b className="num">{fmtMoney(me.mtd.vol)}</b> submitted</span>
              <span>Goal <b className="num">{fmtMoney(me.goal)}</b></span>
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, fontWeight: 800, letterSpacing: '0.12em', textTransform: 'uppercase' }}>Funded volume</div>
            <div className="goal__bar"><div className="goal__bar__fill" style={{ width: fundedPct + '%', background: 'linear-gradient(90deg, var(--orange), var(--orange-light))', boxShadow: '0 0 12px rgba(243,156,18,0.4)' }} /></div>
            <div className="goal__legend">
              <span><b className="num">{fmtMoney(me.funded.vol)}</b> funded</span>
              <span>Stretch <b className="num">{fmtMoney(me.goal * 0.6)}</b></span>
            </div>
          </div>
        </div>
        <div style={{ marginTop: 18, padding: 14, background: 'var(--surface-2)', borderRadius: 'var(--r-md)', fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>
          At current pace you're on track for <b style={{ color: 'var(--text)' }}>{fmtMoney(paceVol)}</b> submissions and <b style={{ color: 'var(--text)' }}>{fmtMoney(paceFunded)}</b> fundings by month-end.
        </div>
      </div>
    </section>
  );
}

// ---------- Tweaks ----------
const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "theme": "light",
  "tvMode": false,
  "podiumMode": "funded",
  "rankBy": "volume",
  "meName": "Andre Yerkanyan",
  "showPodium": true,
  "showTicker": true,
  "autoRotate": false
}/*EDITMODE-END*/;

function Tweaks({ open, setOpen, state, set, aes }) {
  if (!open) return (
    <button className="tweaks__launcher" onClick={()=>setOpen(true)} title="Open tweaks">✦</button>
  );
  return (
    <div className="tweaks">
      <div className="tweaks__head">
        <h3>TWEAKS</h3>
        <button onClick={()=>setOpen(false)}>×</button>
      </div>
      <div className="tweaks__body">
        <div className="tweak">
          <div className="tweak__label">Theme</div>
          <div className="tweak__seg">
            <button className={state.theme==='light'?'is-active':''} onClick={()=>set('theme','light')}>Light</button>
            <button className={state.theme==='dark'?'is-active':''} onClick={()=>set('theme','dark')}>Dark</button>
          </div>
        </div>

        <div className="tweak">
          <div className="tweak__label">Podium timeframe</div>
          <div className="tweak__seg">
            <button className={state.podiumMode==='today'?'is-active':''} onClick={()=>set('podiumMode','today')}>Day</button>
            <button className={state.podiumMode==='wtd'?'is-active':''} onClick={()=>set('podiumMode','wtd')}>Week</button>
            <button className={state.podiumMode==='mtd'?'is-active':''} onClick={()=>set('podiumMode','mtd')}>MTD</button>
            <button className={state.podiumMode==='funded'?'is-active':''} onClick={()=>set('podiumMode','funded')}>Funded</button>
          </div>
        </div>

        <div className="tweak">
          <div className="tweak__label">Rank by</div>
          <div className="tweak__seg">
            <button className={state.rankBy==='count'?'is-active':''} onClick={()=>set('rankBy','count')}>Count</button>
            <button className={state.rankBy==='volume'?'is-active':''} onClick={()=>set('rankBy','volume')}>$ Volume</button>
          </div>
        </div>

        <div className="tweak tweak__toggle">
          <div className="tweak__label" style={{ margin: 0 }}>Show podium</div>
          <div className={`switch ${state.showPodium?'is-on':''}`} onClick={()=>set('showPodium',!state.showPodium)} />
        </div>

        <div className="tweak tweak__toggle">
          <div className="tweak__label" style={{ margin: 0 }}>Show ticker</div>
          <div className={`switch ${state.showTicker?'is-on':''}`} onClick={()=>set('showTicker',!state.showTicker)} />
        </div>

        <div className="tweak tweak__toggle">
          <div className="tweak__label" style={{ margin: 0 }}>TV / big-screen mode</div>
          <div className={`switch ${state.tvMode?'is-on':''}`} onClick={()=>set('tvMode',!state.tvMode)} />
        </div>

        <div className="tweak tweak__toggle">
          <div className="tweak__label" style={{ margin: 0 }}>Auto-rotate podium</div>
          <div className={`switch ${state.autoRotate?'is-on':''}`} onClick={()=>set('autoRotate',!state.autoRotate)} />
        </div>

        <div className="tweak">
          <div className="tweak__label">"You" highlight (for Scorecard)</div>
          <select
            value={state.meName}
            onChange={(e)=>set('meName', e.target.value)}
            style={{
              padding: '8px 10px', borderRadius: 8, border: '1px solid var(--border-strong)',
              background: 'var(--surface)', color: 'var(--text)', fontSize: 13, fontFamily: 'inherit'
            }}
          >
            {aes.map(a => <option key={a.name} value={a.name}>{a.name}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}

// ---------- App ----------
function App() {
  const [state, setState] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    try {
      const saved = JSON.parse(localStorage.getItem('cake-tweaks') || '{}');
      const base = { ...TWEAK_DEFAULTS, ...saved };
      // ?me=Name supports SF merge field {!$User.FullName} for auto-detecting the rep
      const meParam = params.get('me');
      if (meParam) base.meName = decodeURIComponent(meParam);
      return base;
    } catch { return TWEAK_DEFAULTS; }
  });
  const [view, setView] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    const urlView = params.get('view');
    if (urlView === 'board' || urlView === 'scorecard') return urlView;
    return localStorage.getItem('cake-view') || 'board';
  });
  const [tweaksOpen, setTweaksOpen] = useState(false);
  const [tweaksAvailable, setTweaksAvailable] = useState(true);
  const [liveData, setLiveData] = useState(null);

  const set = (k, v) => setState(s => {
    const next = { ...s, [k]: v };
    localStorage.setItem('cake-tweaks', JSON.stringify(next));
    try { window.parent.postMessage({ type: '__edit_mode_set_keys', edits: { [k]: v } }, '*'); } catch {}
    return next;
  });

  useEffect(() => { localStorage.setItem('cake-view', view); }, [view]);

  useEffect(() => {
    const onMsg = (e) => {
      if (e.data?.type === '__activate_edit_mode') setTweaksAvailable(true);
      if (e.data?.type === '__deactivate_edit_mode') { setTweaksAvailable(false); setTweaksOpen(false); }
      // Live data from the LWC host (Salesforce Apex -> postMessage bridge)
      if (e.data?.type === 'cake-data' && e.data.payload) {
        setLiveData({
          aes: e.data.payload.aes,
          goals: e.data.payload.teamGoals
        });
      }
    };
    window.addEventListener('message', onMsg);
    try { window.parent.postMessage({ type: '__edit_mode_available' }, '*'); } catch {}
    // Tell the LWC host we're mounted and ready to receive data
    try { window.parent.postMessage({ type: 'cake-ready' }, '*'); } catch {}
    return () => window.removeEventListener('message', onMsg);
  }, []);

  useEffect(() => {
    if (!state.autoRotate) return;
    const modes = ['today','wtd','mtd','funded'];
    const id = setInterval(() => {
      setState(s => {
        const i = modes.indexOf(s.podiumMode);
        const next = { ...s, podiumMode: modes[(i + 1) % modes.length] };
        localStorage.setItem('cake-tweaks', JSON.stringify(next));
        return next;
      });
    }, 8000);
    return () => clearInterval(id);
  }, [state.autoRotate]);

  // Prefer live data from the SF host (via postMessage); fall back to mock for standalone.
  const aes = liveData?.aes || window.AE_DATA;
  const goals = liveData?.goals || window.TEAM_GOALS;

  const rootClass = [
    state.theme === 'dark' ? 'theme-dark' : '',
    state.tvMode ? 'tv' : '',
  ].join(' ');

  return (
    <div className={rootClass} style={{ minHeight: '100vh' }}>
      <TopBar view={view} setView={setView} />
      {state.showTicker && view === 'board' && <Ticker aes={aes} />}
      {view === 'board' ? (
        <div className="view" data-screen-label="01 Leaderboard">
          <Hero aes={aes} goals={goals} />
          {state.showPodium && <Podium aes={aes} mode={state.podiumMode} meName={state.meName} rankBy={state.rankBy} />}
          <Boards aes={aes} meName={state.meName} isTv={state.tvMode} />
        </div>
      ) : (
        <div data-screen-label="02 Scorecard"><Scorecard aes={aes} meName={state.meName} goals={goals} /></div>
      )}
      {tweaksAvailable && <Tweaks open={tweaksOpen} setOpen={setTweaksOpen} state={state} set={set} aes={aes} />}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
