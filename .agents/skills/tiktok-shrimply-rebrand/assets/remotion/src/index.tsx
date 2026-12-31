import React from "react";
import {
  AbsoluteFill,
  Composition,
  Img,
  Sequence,
  registerRoot,
  staticFile,
  useCurrentFrame,
  delayRender,
  continueRender,
} from "remotion";
import "./feeding-rate.css";
const hold = delayRender();
Promise.all(
  [
    "cormorant-garamond-latin-wght-normal",
    "cormorant-garamond-latin-wght-italic",
    "dm-sans-latin-wght-normal",
  ].map(async (name) => {
    const font = new FontFace(
      name.startsWith("dm")
        ? "DM Sans Variable"
        : "Cormorant Garamond Variable",
      "url(" + staticFile(name + ".woff2") + ")",
      {
        weight: "300 700",
        style: name.endsWith("italic") ? "italic" : "normal",
      },
    );
    document.fonts.add(await font.load());
  }),
).then(() => continueRender(hold));
const ease = (n: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, n)), 3);
const box = (
  left: number,
  top: number,
  width: number,
): React.CSSProperties => ({ position: "absolute", left, top, width });
const blue = "#286d98";
function Check({ t }: { t: number }) {
  return (
    <svg width="65" height="65" viewBox="0 0 64 64" style={{ flexShrink: 0 }}>
      <circle cx="32" cy="32" r="30" fill={blue} />
      <path
        d="M17 32L28 43L48 21"
        fill="none"
        stroke="white"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="6"
        pathLength="1"
        strokeDasharray="1"
        strokeDashoffset={1 - ease(t / 14)}
      />
    </svg>
  );
}
function Beat({
  tag,
  a,
  b,
  art,
  body = "",
  rows = [],
  mode = "",
  size = 105,
}: {
  tag: string;
  a: string;
  b: string;
  art: number;
  body?: string;
  rows?: string[];
  mode?: string;
  size?: number;
}) {
  const f = useCurrentFrame(),
    end = mode === "end",
    index = art > 3 ? art - 2 : art;
  const rise = (start: number) => ({
    opacity: ease((f - start) / 12),
    transform: "translateY(" + 26 * (1 - ease((f - start) / 15)) + "px)",
  });
  const bottom = end
    ? 1490
    : rows.length === 3 || body.length > 62
      ? 1010
      : rows.length || body.length > 35
        ? 935
        : 850;
  const zoom =
    1.017 +
    (mode === "myth"
      ? 0.15
      : mode === "length"
        ? 0.23
        : tag === "FAKTA"
          ? 0.1
          : mode === "time"
            ? 0.07
            : 0) +
    f * 0.00038;
  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          overflow: "hidden",
          transform: "scale(" + zoom + ")",
          transformOrigin: "50% 70%",
        }}
      >
        <Img
          src={staticFile(index < 2 ? "benur.png" : "farm.png")}
          style={{
            ...box(
              index % 2 ? -1080 : 0,
              end ? -15 : index === 1 ? -105 : index === 0 ? -45 : -100,
              2160,
            ),
          }}
        />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, #fcfbf976 0px,#fcfbf9ec 330px,#fcfbf9f5 " +
            (bottom - 135) +
            "px,#fcfbf9ed " +
            bottom +
            "px, transparent " +
            (bottom + 210) +
            "px)",
        }}
      />
      {index === 1 &&
        Array.from({ length: 20 }, (_, i) => (
          <div
            key={i}
            style={{
              ...box(
                (i * 227 + f * 0.55) % 1080,
                1920 - ((i * 71 + f * 2) % 860),
                7 + (i % 5) * 2,
              ),
              aspectRatio: "1",
              borderRadius: "50%",
              border: "2px solid #ffffff99",
              background: "#ffffff24",
            }}
          />
        ))}
      {mode === "swim" && (
        <svg style={box(0, 1080, 1080)} height="675">
          {[80, 585].map((y) => (
            <g
              key={y}
              transform={"translate(" + (((f * 3) % 215) - 215) + " " + y + ")"}
            >
              {Array.from({ length: 7 }, (_, i) => (
                <path
                  key={i}
                  transform={"translate(" + i * 215 + " 0)"}
                  d="M0 -22L32 0L0 22"
                  fill="none"
                  stroke="#fffd"
                  strokeLinecap="round"
                  strokeWidth="7"
                />
              ))}
            </g>
          ))}
        </svg>
      )}
      {mode === "gut" && (
        <svg style={box(0, 1000, 1080)} height="900">
          <circle
            cx={522 + 376 * ease((f - 51) / 36)}
            cy={352 + 268 * ease((f - 51) / 36)}
            r={118 * ease((f - 8) / 20)}
            fill="none"
            stroke="#fffcf5"
            strokeWidth="6"
          />
        </svg>
      )}
      {mode === "time" && (
        <svg viewBox="0 0 160 160" style={box(94, 1085, 170)}>
          <circle cx="80" cy="80" r="77" fill="#fcfbf9ed" />
          <circle
            cx="80"
            cy="80"
            r="65"
            fill="none"
            stroke={blue}
            strokeWidth="7"
          />
          <path
            d="M80 80V33"
            stroke={blue}
            strokeWidth="8"
            strokeLinecap="round"
            transform={"rotate(" + f * 3 + " 80 80)"}
          />
          <path
            d="M80 80L107 96"
            stroke={blue}
            strokeWidth="8"
            strokeLinecap="round"
          />
        </svg>
      )}
      <div
        className={end ? "scene cta" : "scene"}
        style={{
          justifyContent: "flex-start",
          top: end ? 405 : 365,
          right: 135,
          gap: 34,
        }}
      >
        {!end && (
          <p
            style={{
              fontSize: 39,
              fontWeight: 500,
              color: blue,
              lineHeight: 1.25,
            }}
          >
            {tag.replace("   /   ", "   ")}
          </p>
        )}
        <h1
          style={{
            fontSize: end ? 109 : size + 6,
            whiteSpace: "pre-line",
            fontVariantNumeric: "lining-nums",
          }}
        >
          {a}
          <em style={end ? {} : rise(1)}>{b}</em>
        </h1>
        {body && <p style={{ ...rise(5), textWrap: "balance" }}>{body}</p>}
        {rows.length > 0 && (
          <div style={{ display: "grid", gap: 14 }}>
            {rows.map((r, i) => (
              <p
                key={r}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 22,
                  ...rise(4 + 10 * i),
                }}
              >
                <Check t={f - i * 10 - 8} />
                {r}
              </p>
            ))}
          </div>
        )}
        {end && (
          <>
            <div className="cta-domain" style={rise(30)}>
              <p>www.shrimplytech.com</p>
            </div>
            <div className="cta-resource" style={rise(66)}>
              <p>
                https://www.shrimplytech.com
                <br />
                /id/resources/cara-memilih-benur-vaname
              </p>
            </div>
          </>
        )}
      </div>
    </AbsoluteFill>
  );
}
const Video = () => (
  <AbsoluteFill className="video">
    <Sequence from={0} durationInFrames={105} name="Kantong">
      <Beat
        tag="SEBELUM TEBAR"
        a="Benur mu terlihat"
        b="sehat di kantong."
        art={0}
        mode="hook"
        body="Lalu kamu tebar di kolam mu."
      />
    </Sequence>
    <Sequence from={105} durationInFrames={105} name="Kolam">
      <Beat
        tag="SETELAH TEBAR"
        a="Seminggu"
        b="setelah tebar..."
        art={3}
        body="Kok banyak benur yang hilang?"
      />
    </Sequence>
    <Sequence from={210} durationInFrames={105} name="Mitos">
      <Beat
        tag="MITOS"
        a="Kelihatan sehat,"
        b="pasti siap tebar."
        art={0}
        mode="myth"
        body="Jangan cuma lihat penampilannya."
      />
    </Sequence>
    <Sequence from={315} durationInFrames={150} name="Fakta">
      <Beat
        tag="FAKTA"
        a="Di bawah PL10,"
        b="masih terlalu muda."
        size={94}
        art={1}
        body="Saat pindah air, benur belum bisa menjaga keseimbangan air dan garam di tubuhnya."
      />
    </Sequence>
    <Sequence from={465} durationInFrames={120} name="Stres">
      <Beat
        tag="KENAPA BISA HILANG?"
        a="Perjalanan dan"
        b="air baru bikin stres."
        size={93}
        art={2}
        mode="stress"
        body="Akibatnya, lebih sedikit benur yang bertahan hidup."
      />
    </Sequence>
    <Sequence from={585} durationInFrames={90} name="Tiga hal">
      <Beat
        tag="SEBELUM KAMU TEBAR"
        a="Cek dulu"
        b="tiga hal ini."
        art={3}
        rows={["Dokumen", "Umur dan kondisi benur", "Aklimatisasi"]}
      />
    </Sequence>
    <Sequence from={675} durationInFrames={135} name="Dokumen">
      <Beat
        tag="CEK 1   /   DOKUMEN"
        a="Minta dokumen"
        b="dari hatchery."
        art={0}
        rows={["Sertifikat SPF", "Hasil PCR untuk batch yang kamu beli"]}
      />
    </Sequence>
    <Sequence from={810} durationInFrames={135} name="Patogen">
      <Beat
        tag="CEK 1   /   DOKUMEN"
        a="Benur tanpa dokumen"
        b="bisa tampak sama."
        size={84}
        art={1}
        body="Kamu nggak bisa melihat patogen dari warna atau gerak benur."
      />
    </Sequence>
    <Sequence from={945} durationInFrames={120} name="Umur">
      <Beat
        tag="CEK 2   /   UMUR DAN UKURAN"
        a="Tebar benur"
        b="PL10 sampai PL12."
        size={96}
        art={1}
        mode="length"
        body="Panjang minimal 0,8 cm. Jangan tebar yang terlalu muda."
      />
    </Sequence>
    <Sequence from={1065} durationInFrames={120} name="Gerak">
      <Beat
        tag="CEK 2   /   GERAK"
        a="Pilih yang aktif"
        b="berenang melawan arus."
        size={84}
        mode="swim"
        art={1}
        body="Cari benur yang ukurannya seragam."
      />
    </Sequence>
    <Sequence from={1185} durationInFrames={120} name="Tubuh">
      <Beat
        tag="CEK 2   /   KONDISI"
        a="Perhatikan"
        b="tubuh benur."
        mode="gut"
        art={1}
        rows={["Tubuh bening", "Usus terlihat berisi", "Ekor nggak bengkok"]}
      />
    </Sequence>
    <Sequence from={1305} durationInFrames={120} name="Waktu">
      <Beat
        tag="CEK 3   /   AKLIMATISASI"
        a="Luangkan waktu"
        b="2 sampai 3 jam."
        art={2}
        mode="time"
        body="Jangan langsung tuang benur ke kolam mu."
      />
    </Sequence>
    <Sequence from={1425} durationInFrames={120} name="Air">
      <Beat
        tag="CEK 3   /   AKLIMATISASI"
        a="Samakan"
        b="secara bertahap."
        art={4}
        rows={["Suhu air", "Salinitas atau kadar garam"]}
      />
    </Sequence>
    <Sequence from={1545} durationInFrames={150} name="Keseimbangan">
      <Beat
        tag="KENAPA HARUS PELAN?"
        a="Suhu dan salinitas"
        b="berubah mendadak?"
        size={89}
        art={1}
        body="Udang mu jadi sulit menjaga keseimbangan air dan garam di tubuhnya."
      />
    </Sequence>
    <Sequence from={1695} durationInFrames={165} name="Panduan">
      <Beat
        tag=""
        a="Benur, PL10 dan"
        b={"sertifikat SPF\nsebelum tebar"}
        size={94}
        art={5}
        mode="end"
      />
    </Sequence>
    <Img
      src={staticFile("shrimply-logo.png")}
      style={{ ...box(88, 177, 258), height: "auto" }}
    />
  </AbsoluteFill>
);
registerRoot(() => (
  <Composition
    id="Benur"
    component={Video}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={1860}
  />
));
