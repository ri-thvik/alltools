import React, { useState, useEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Link,
  NavLink,
  useLocation,
  useNavigate,
} from "react-router";
import {
  FileText,
  Files,
  Image,
  Type,
  Braces,
  Table2,
  Layers,
  Folder,
  Star,
  Sun,
  Moon,
  Monitor,
  ChevronDown,
  Search,
  Menu,
  X,
  ArrowRight,
  Flame,
  ShieldCheck,
  History,
  LayoutGrid,
  Sparkles,
  Scissors,
  QrCode,
  KeyRound,
  ImageDown,
  Images,
  Check,
  ArrowUpRight,
  CodeXml,
  Timer,
  FileArchive,
  Calculator,
  Palette,
  Crop,
  ScanText,
  FileOutput,
  Clock,
  RefreshCw,
  FileMinus,
  FilePlus,
  CaseSensitive,
  Hash,
  Calendar,
  RotateCw,
} from "lucide-react";
import { tools, lookup, categories, popular, featured } from "./catalog.mjs";
import "@fontsource-variable/inter/index.css";
import "./style.css";
class Recovery extends React.Component {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="empty" role="alert">
        This workspace could not load. Check your connection or reload the page.
        <button onClick={() => location.reload()}>Reload</button>
      </div>
    ) : (
      this.props.children
    );
  }
}
const Workspace = lazy(() => import("./Workspace.jsx"));
const icons = {
  pdf: FileText,
  image: Image,
  text: Type,
  developer: CodeXml,
  data: Table2,
  productivity: Layers,
  files: Folder,
};
const special = {
  "pdf-merger": Files,
  "image-compressor": ImageDown,
  "json-formatter": Braces,
  "word-counter": Type,
  "qr-generator": QrCode,
  "pdf-splitter": Scissors,
  "password-generator": KeyRound,
  "image-converter": Images,
};
function Icon({ cat, id = "" }) {
  const I =
    special[id] ||
    Object.entries({
      calculator: Calculator,
      stopwatch: Clock,
      timer: Timer,
      color: Palette,
      crop: Crop,
      ocr: ScanText,
      extractor: FileOutput,
      converter: RefreshCw,
      zip: FileArchive,
      compressor: FileMinus,
      "to-pdf": FilePlus,
      case: CaseSensitive,
      hash: Hash,
      date: Calendar,
      rotator: RotateCw,
      json: Braces,
    }).find(([s]) => id.includes(s))?.[1] ||
    icons[cat];
  return (
    <span
      className="icon"
      style={{
        "--tone":
          {
            "password-generator": "#ec4899",
            "image-converter": "#039fa5",
            "pdf-splitter": "#f35831",
          }[id] || categories[cat][2],
      }}
    >
      <I />
    </span>
  );
}
function store(key, init) {
  const [value, set] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? init;
    } catch {
      return init;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [value]);
  return [value, set];
}
const logo = (
  <Link className="logo" to="/">
    <img width="37" src="/logo.svg" alt="" />
    TOOLBOX
  </Link>
);
const entries = Object.entries(categories);
function Header() {
  const [menu, set] = useState(""),
    [theme, change] = store("theme", "System"),
    { pathname } = useLocation();
  useEffect(() => set(""), [pathname]);
  useEffect(() => {
    const m = matchMedia("(prefers-color-scheme: dark)"),
      sync = () =>
        document.documentElement.classList.toggle(
          "dark",
          theme === "Dark" || (theme === "System" && m.matches),
        );
    sync();
    m.onchange = sync;
    return () => (m.onchange = null);
  }, [theme]);
  useEffect(() => {
    const close = (e) => {
      if (
        e.key === "Escape" ||
        (e.type === "pointerdown" && !e.target.closest("header"))
      )
        set("");
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, []);
  const toggle = (v) => set(menu === v ? "" : v);
  return (
    <header>
      <div
        className="wrap bar"
        onClick={(e) => {
          if (e.target.closest("a")) set("");
        }}
      >
        {logo}
        <nav className={menu === "mobile" ? "opened" : ""}>
          <NavLink to="/">Home</NavLink>
          <NavLink to="/tools">All Tools</NavLink>
          <div className="dropdown">
            <button
              className={pathname.startsWith("/categories") ? "active" : ""}
              onClick={() => toggle("cats")}
            >
              Categories <ChevronDown size={15} />
            </button>
            {menu === "cats" && (
              <div className="popup">
                <Link to="/categories">
                  All categories <ArrowRight size={16} />
                </Link>
                {entries.map(([c, [n]]) => (
                  <Link key={c} to={"/categories/" + c}>
                    <Icon cat={c} />
                    {n} tools
                  </Link>
                ))}
              </div>
            )}
          </div>
          <NavLink className="mobile" to="/categories">
            Categories
          </NavLink>
          <NavLink to="/favorites">Favorites</NavLink>
          <NavLink to="/about">About</NavLink>
        </nav>
        <div className="row">
          <button
            className="theme"
            aria-label="Theme"
            onClick={() => toggle("theme")}
          >
            <Sun size={20} className="sun" />
            <Moon size={20} className="moon" />
          </button>
          {menu === "theme" && (
            <div className="popup right">
              {[Sun, Moon, Monitor].map((I, i) => {
                const n = ["Light", "Dark", "System"][i];
                return (
                  <button
                    key={n}
                    onClick={() => {
                      change(n);
                      set("");
                    }}
                  >
                    <I size={18} />
                    {n}
                    {theme === n && <Check size={15} />}
                  </button>
                );
              })}
            </div>
          )}
          <button
            className="mobile"
            aria-label="Menu"
            onClick={() => toggle("mobile")}
          >
            {menu === "mobile" ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
function Artwork() {
  return (
    <div className="art" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <img key={i} src={`/${i}.webp`} alt="" />
      ))}
      <svg viewBox="0 0 1200 400" preserveAspectRatio="none">
        <g fill="none" stroke="#e5b38b" strokeWidth="1.6" strokeDasharray="5 6">
          <path d="M-60 193Q90 266 144 192C192 118 75 139 145 217L210 287" />
          <path d="M1080 105C1013 133 972 224 1040 213S1045 146 1006 221Q968 282 1139 329" />
        </g>
        {[
          [222, 89, 13],
          [55, 297, 9],
          [981, 64, 8],
          [1152, 231, 13],
          [920, 315, 7],
          [295, 207, 6],
        ].map(([x, y, r]) => (
          <path
            key={x}
            fill="#ffad45"
            transform={`translate(${x} ${y}) scale(${r / 10})`}
            d="M0 -12Q1 -1 10 0Q1 1 0 12Q-1 1 -10 0Q-1 -1 0 -12"
          />
        ))}
      </svg>
    </div>
  );
}
function SearchBox({ q, set, match }) {
  const go = useNavigate();
  useEffect(() => {
    function key(e) {
      if (
        (e.key === "k" && (e.ctrlKey || e.metaKey)) ||
        (e.key === "/" && e.target.tagName !== "INPUT")
      ) {
        e.preventDefault();
        document.querySelector("#query")?.focus();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <div className="search">
      <Search size={23} />
      <input
        id="query"
        type="text"
        aria-label="Search tools"
        placeholder="Search for a tool..."
        value={q}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") set("");
          if (q && e.key === "Enter" && match[0]) go(match[0].url);
        }}
      />
      {q ? (
        <button aria-label="Clear search" onClick={() => set("")}>
          <X />
        </button>
      ) : (
        <kbd>⌘ K</kbd>
      )}
    </div>
  );
}
function App() {
  const path = useLocation().pathname.replace(/\/$/, "") || "/",
    [fav, F] = store("favorites", []),
    [recent, R] = store("recent", []),
    [query, Q] = useState("");
  const home = path === "/",
    tool = tools.find((t) => t.url === path),
    cat = entries.find(([c]) => path === "/categories/" + c)?.[0],
    favorites = path === "/favorites",
    all = path === "/tools",
    cats = path === "/categories",
    about = path === "/about",
    privacy = path === "/privacy";
  const title = home
    ? "Everything you need. One simple toolbox."
    : tool?.name ||
      (cat
        ? categories[cat][0] + " Tools"
        : favorites
          ? "Favorites"
          : cats
            ? "Categories"
            : all
              ? "All Tools"
              : about
                ? "About TOOLBOX"
                : privacy
                  ? "Privacy"
                  : "Page not found");
  useEffect(() => {
    window.scrollTo(0, 0);
    Q("");
    document.title = title + " · TOOLBOX";
    document.querySelector("meta[name=description]").content =
      tool?.desc || title + " Free utilities that run in your browser.";
    document.querySelector('meta[property="og:title"]').content =
      document.title;
    document.querySelector('meta[property="og:description"]').content =
      document.querySelector("meta[name=description]").content;
    if (tool)
      R((r) => [tool.id, ...r.filter((x) => x !== tool.id)].slice(0, 4));
  }, [path]);
  function star(t) {
    const on = fav.includes(t.id);
    return (
      <button
        aria-label={(on ? "Remove from" : "Add to") + " favorites: " + t.name}
        aria-pressed={on}
        className="star"
        onClick={() => F(on ? fav.filter((x) => x !== t.id) : [t.id, ...fav])}
      >
        <Star size={19} fill={on ? "currentColor" : "none"} />
      </button>
    );
  }
  const q = query.trim().toLowerCase(),
    match = tools.filter(
      (t) =>
        (!favorites || fav.includes(t.id)) &&
        (!cat || t.cat === cat) &&
        q
          .split(/\s+/)
          .every((w) =>
            [t.cat, t.name, t.desc, t.keywords, t.id]
              .join(" ")
              .toLowerCase()
              .includes(w),
          ),
    );
  function cards(list) {
    return list.length ? (
      <div className="grid4">
        {list.map((t) => (
          <article key={t.id}>
            <Link to={t.url}>
              <div className="row">
                <Icon {...t} />
                <small>{categories[t.cat][0]}</small>
              </div>
              <h3>{t.name}</h3>
              <p>{t.desc}</p>
            </Link>
            {star(t)}
          </article>
        ))}
      </div>
    ) : (
      <div className="empty">
        {favorites && !fav.length
          ? "Select the star on a tool to save it here."
          : "No tools found. Try a shorter search like “PDF” or “color”."}{" "}
        <Link to="/tools" onClick={() => Q("")}>
          Explore all tools
        </Link>
      </div>
    );
  }
  const browse = (
    <div className="grid4">
      {entries.map(([c, [n, d]]) => (
        <Link className="category" key={c} to={"/categories/" + c}>
          <div className="row">
            <Icon cat={c} />
            <b>{n} Tools</b>
            <ArrowUpRight size={17} />
          </div>
          <p>{d}</p>
          {tools.filter((t) => t.cat === c).length} tools
        </Link>
      ))}
    </div>
  );
  const search = <SearchBox q={query} set={Q} match={match} />,
    section = (I, n, body, to = "") => (
      <section>
        <div className="heading">
          <h2>
            <I />
            {n}
          </h2>
          {to && (
            <Link to={"/" + to}>
              View all {to} <ArrowRight size={17} />
            </Link>
          )}
        </div>
        {body}
      </section>
    );
  const notice = (
    <div className="notice">
      <ShieldCheck />
      <div>
        <h3>Private by design</h3>
        <p>
          Your files are processed on your device, not uploaded to a server. No
          account required.
        </p>
        <Link to="/privacy">How privacy works →</Link>
      </div>
    </div>
  );
  return (
    <>
      <Header />
      <main>
        {home ? (
          <>
            <div className="hero">
              <Artwork />
              <div className="heroCopy">
                <h1>
                  Everything you need.
                  <br />
                  <em>One simple toolbox.</em>
                </h1>
                <p>Free online tools that run privately in your browser.</p>
                {search}
              </div>
            </div>
            <div className="wrap">
              {q ? (
                section(
                  Search,
                  `Search results (${match.length})`,
                  cards(match),
                )
              ) : (
                <>
                  {section(
                    Flame,
                    "Popular tools",
                    cards(popular.map(lookup)),
                    "tools",
                  )}
                  {!!recent.length &&
                    section(
                      History,
                      "Recently used",
                      cards(recent.map(lookup).filter(Boolean)),
                    )}
                  {section(
                    LayoutGrid,
                    "Browse categories",
                    browse,
                    "categories",
                  )}
                  {section(
                    Sparkles,
                    "Featured tools",
                    cards(featured.map(lookup)),
                  )}
                  {notice}
                </>
              )}
            </div>
          </>
        ) : tool ? (
          <div className="wrap narrow">
            <div className="crumb">
              <Link to="/">Home</Link> /{" "}
              <Link to={"/categories/" + tool.cat}>
                {categories[tool.cat][0]} Tools
              </Link>{" "}
              / {title}
            </div>
            <div className="row">
              <Icon {...tool} />
              <h1>{title}</h1>
              {star(tool)}
            </div>
            <p>{tool.desc}</p>
            <div className="local">
              <ShieldCheck size={17} /> Local processing · Your files stay on
              your device
            </div>
            <Recovery key={tool.id}>
              <Suspense fallback="Loading tool…">
                <Workspace t={tool} />
              </Suspense>
            </Recovery>
          </div>
        ) : (
          <div className="wrap page">
            <h1>{title}</h1>
            {about || privacy ? (
              <div className="copy">
                {about ? (
                  <>
                    <p>
                      TOOLBOX brings {tools.length} free utilities together in
                      one browser workspace. Edit an image, check a spreadsheet
                      or organize a PDF without installing software.
                    </p>
                    <p>
                      Search with Ctrl K or ⌘ K. Star tools to build your
                      personal collection on this device.
                    </p>
                    {notice}
                  </>
                ) : (
                  <>
                    <p>
                      Files and text are processed in this tab. TOOLBOX has no
                      file upload endpoint, accounts or analytics. Downloads are
                      only saved when you request them.
                    </p>
                    <h2>What stays on your device</h2>
                    <p>
                      Local storage remembers your theme, favorite tool IDs and
                      the last four tools opened. Clear site data to remove
                      these preferences. We don’t save input files or results.
                      Your browser may keep downloads, clipboard contents or
                      form history.
                    </p>
                    <h2>Network access</h2>
                    <p>
                      The host receives normal page requests including the tool
                      URL. OCR and segmentation fetch code, language packs and
                      model weights from this site on demand. No input data is
                      sent with these asset requests. Processing runs locally.
                      Browser extensions and links you choose to follow have
                      their own privacy policies.
                    </p>
                  </>
                )}
                <Link to="/tools">Browse all tools →</Link>
              </div>
            ) : cats ? (
              browse
            ) : all || favorites || cat ? (
              <>
                <p>
                  {cat ? categories[cat][1] + " " : ""}
                  {match.length} tools
                </p>
                {search}
                {!favorites && (
                  <div className="filters">
                    <Link className={all ? "chosen" : ""} to="/tools">
                      All
                    </Link>
                    {entries.map(([c, [name]]) => (
                      <Link
                        key={c}
                        className={cat === c ? "chosen" : ""}
                        to={"/categories/" + c}
                      >
                        {name}
                      </Link>
                    ))}
                  </div>
                )}
                {cards(match)}
              </>
            ) : (
              <Link to="/">Return home →</Link>
            )}
          </div>
        )}
      </main>
      <footer>
        <div className="wrap bar">
          {logo}
          <Link to="/about">About</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/tools">All Tools</Link>
          {import.meta.env.PROD && (
            <a href="/toolbox.zip" download>
              Source ZIP
            </a>
          )}
          {document.querySelector("meta[name=static-archive]") && (
            <a href="/toolbox-dist.zip" download>
              Deploy ZIP
            </a>
          )}
        </div>
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
