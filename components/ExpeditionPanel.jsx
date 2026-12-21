'use client';

import { useState } from 'react';

const TABS = [
  { id: 'rumor', label: 'Rumor' },
  { id: 'rune', label: 'Rune' },
];

const TIER_STYLES = {
  'S+': 'bg-accent4/15 border-accent4/40 text-accent4',
  S: 'bg-accent3/15 border-accent3/40 text-accent3',
  'A+': 'bg-accent2/15 border-accent2/40 text-accent2',
  A: 'bg-accent/15 border-accent/40 text-accent',
  B: 'bg-bg border-border text-muted',
  'B–C': 'bg-bg border-border text-muted',
  C: 'bg-bg border-border text-muted',
  D: 'bg-red-400/10 border-red-400/35 text-red-400',
};

const RUNE_COLOR_STYLES = {
  gold: 'bg-accent4/15 border-accent4/40 text-accent4',
  purple: 'bg-accent3/15 border-accent3/40 text-accent3',
  blue: 'bg-accent/15 border-accent/40 text-accent',
};

const RUMOR_ROWS = [
  {
    tier: 'S+',
    note: 'Bắt buộc mở',
    rumor: 'Fallen stars...',
    island: 'Moor of Fallen Skies',
    value:
      'Chứa Remnant đặc biệt nhiều slot (lên tới 8–10 rune), dễ nổ ra phần thưởng cực lớn.',
  },
  {
    tier: 'S+',
    note: 'Săn boss/gem',
    rumor: 'Crazed Chieftain...',
    island: 'The Jade Isles',
    value:
      "Boss không thuộc Expedition nhưng có tỷ lệ rơi ngọc đắt giá (Rakiata's Flow).",
  },
  {
    tier: 'A+',
    note: 'Rất ngon',
    rumor: 'Cold as ice...',
    island: 'Frigid Bluffs',
    value:
      'Dạng Expedition cổ điển với các Remnant buff quái tổng thể rất mạnh và đồ rơi độc quyền.',
  },
  {
    tier: 'A',
    note: 'Ưu tiên farm tiền',
    rumor: 'Unknown ruins...',
    island: 'Exhumed Ruins',
    value:
      'Kích hoạt 3 Precursor Leyline (dấu X) để mở miễn phí 1 vùng biển mới, tự hoàn vốn Logbook.',
  },
  {
    tier: 'A',
    note: 'Ưu tiên farm tiền',
    rumor: "Nothin' to drink...",
    island: 'Stagnant Basin',
    value: 'Địa hình thoáng, nhiều Remnant cho Oils và nổ chuỗi lớn.',
  },
  {
    tier: 'A',
    note: 'Ưu tiên farm tiền',
    rumor: 'Endless cliffs...',
    island: 'Craggy Peninsula',
    value: 'Tăng mạnh Item Rarity và thêm Rogue Exiles.',
  },
  {
    tier: 'A',
    note: 'Ưu tiên farm tiền',
    rumor: 'Sulphite!...',
    island: 'Scorched Cay',
    value: 'Tăng Item Rarity và có boss ẩn ăn quặng Sulphite.',
  },
  {
    tier: 'A',
    note: 'Map đặc biệt',
    rumor: 'Reflective waters... / All that glitters...',
    island: 'The Fractured Lake / Castaway',
    value:
      'Map unique rơi phôi nhẫn mirror hoặc rớt cực nhiều Gold (500–1000%).',
  },
  {
    tier: 'B',
    note: 'Tạm ổn',
    rumor: "Wild roaming free... / Somethin' fishy...",
    island: 'Lush Isle / Barren Atoll',
    value:
      'Nhiều EXP, Beyond, Hoards hoặc rương/amulet kháng nguyên tố, nhặt thêm nếu tiện đường.',
  },
  {
    tier: 'B–C',
    note: 'Chỉ đi khi làm quest',
    rumor:
      'Origin of the fall... / Stardrinker... / The last to fall... / End of the circle...',
    island:
      'Obscure Island, Secluded Temple, Mournful Cliffside, Sprawling Jungle',
    value:
      'Gọi 4 boss Expedition (Olroth, Uhtred, Vorana, Medved) — chỉ ưu tiên nếu đang cần lấy điểm Atlas hoặc săn đồ unique riêng của boss.',
  },
  {
    tier: 'D',
    note: 'Nên né',
    rumor:
      "Warm but risky... / It's dry at least... / Bleak and awful... / Almost paradise... / A good fellow...",
    island:
      'Grazed Prairie, Sloughed Gully, Bleached Shoals, Untainted Paradise, Moment of Zen',
    value:
      'Địa hình xấu, cơ chế rườm rà hoặc map chỉ cho EXP/NPC bán đồ, kém hiệu quả khi farm currency.',
  },
];

const RUNE_ROWS = [
  {
    tier: 'S+',
    note: 'Bắt buộc săn đầu chuỗi',
    name: 'Opulent',
    icon: '/poe/expedition/RemnantRuneOpulent.webp',
    colorLabel: 'Vàng (Hiếm)',
    colorTone: 'gold',
    effect:
      'Tăng mạnh Item Rarity cho quái; thiếu viên này lượng loot rơi ra giảm đi một nửa.',
  },
  {
    tier: 'S',
    note: 'Ưu tiên hàng đầu',
    name: 'Power',
    icon: '/poe/expedition/RemnantRareRunePower.webp',
    colorLabel: 'Tím',
    colorTone: 'purple',
    effect:
      'Nâng cấp sức mạnh của tất cả các runic modifier khác trên cùng Remnant, nhân đồ rơi cực lớn.',
  },
  {
    tier: 'S',
    note: 'Ưu tiên hàng đầu',
    name: 'Death',
    icon: '/poe/expedition/RemnantRareRuneDeath.webp',
    colorLabel: 'Tím',
    colorTone: 'purple',
    effect: 'Tăng độ nguy hiểm và giá trị phần thưởng của wave quái rất mạnh.',
  },
  {
    tier: 'S',
    note: 'Ưu tiên hàng đầu',
    name: 'Bond',
    icon: '/poe/expedition/RemnantRareRuneBond.webp',
    colorLabel: 'Tím',
    colorTone: 'purple',
    effect:
      'Buff quái liên kết, cộng hưởng rất tốt với các rune tím khác và nhánh tăng loot theo số modifier.',
  },
  {
    tier: 'A',
    note: 'Ngon, lấy nếu build chịu nổi',
    name: 'Oath',
    icon: '/poe/expedition/RemnantRareRuneOath.webp',
    colorLabel: 'Tím',
    colorTone: 'purple',
    effect:
      'Tăng nhiều phần thưởng nhưng bắt buộc phải giết toàn bộ đệ của quái Rare (dễ gây kẹt/chết nếu build thiếu sát thương diện rộng).',
  },
  {
    tier: 'A',
    note: 'Tốt ở giai đoạn giữa',
    name: 'Time',
    icon: '/poe/expedition/RemnantRareRuneTime.webp',
    colorLabel: 'Tím',
    colorTone: 'purple',
    effect:
      'Buff tốc độ/cơ chế wave, đáng lấy để cộng dồn số lượng modifier cho các Remnant cuối.',
  },
  {
    tier: 'A',
    note: 'Viên xanh duy nhất nên lấy',
    name: 'Rebirth',
    icon: '/poe/expedition/RemnantRuneRebirth.webp',
    colorLabel: 'Xanh',
    colorTone: 'blue',
    effect:
      'Hồi sinh quái sau khi chết, nhân đôi số lần rớt đồ từ các quái Rare đã được buff.',
  },
];

const REMAINING_PURPLE_RUNES = [
  {
    name: 'Sky',
    icon: '/poe/expedition/RemnantRareRuneSky.webp',
    effect: 'Remnant triệu hồi Elemental Tornados.',
  },
  {
    name: 'Earth',
    icon: '/poe/expedition/RemnantRareRuneEarth.webp',
    effect: 'Remnant triệu hồi Earthly Spires.',
  },
  {
    name: 'Life',
    icon: '/poe/expedition/RemnantRareRuneLife.webp',
    effect: 'Quái nhận Shared Life, tăng độ trâu (+25% / +50% với Power) và giảm hồi máu.',
  },
  {
    name: 'Ward',
    icon: '/poe/expedition/RemnantRareRuneWard.webp',
    effect: 'Quái được bảo vệ bởi Runic Ward (+35% máu thành Ward, tăng sát thương & tốc độ khi còn Ward).',
  },
  {
    name: 'Soul',
    icon: '/poe/expedition/RemnantRareRuneSoul.webp',
    effect: 'Quái nhận Union of Souls.',
  },
];

const REMAINING_BLUE_RUNES = [
  {
    name: 'Wisdom',
    icon: '/poe/expedition/RemnantRuneWisdom.webp',
    effect: 'Quái cho thêm kinh nghiệm (+100% EXP / +200% với Power).',
  },
  {
    name: 'Fire',
    icon: '/poe/expedition/RemnantRuneFire.webp',
    effect: 'Quái nhận thêm 10% (20% với Power) sát thương Lửa.',
  },
  {
    name: 'Cold',
    icon: '/poe/expedition/RemnantRuneCold.webp',
    effect: 'Quái nhận thêm 10% (20% với Power) sát thương Băng.',
  },
  {
    name: 'Lightning',
    icon: '/poe/expedition/RemnantRuneLightning.webp',
    effect: 'Quái nhận thêm 10% (20% với Power) sát thương Sét.',
  },
  {
    name: 'Tempest',
    icon: '/poe/expedition/RemnantRuneTempest.webp',
    effect: 'Quái kháng Shock & Chill; mọi sát thương đều gây Shock và Chill.',
  },
  {
    name: 'Momentum',
    icon: '/poe/expedition/RemnantRuneMomentum.webp',
    effect: 'Quái tăng tốc độ chạy và không thể bị làm chậm dưới mức cơ bản.',
  },
  {
    name: 'Bloodletting',
    icon: '/poe/expedition/RemnantRuneBloodletting.webp',
    effect: 'Quái hút máu, không thể bị hút máu/ES và gây Corrupted Blood khi đánh trúng.',
  },
  {
    name: 'Stone',
    icon: '/poe/expedition/RemnantRuneStone.webp',
    effect: 'Quái tăng giáp, tăng ngưỡng Stun và có Earthly Prison.',
  },
  {
    name: 'Adaptive',
    icon: '/poe/expedition/RemnantRuneAdaptive.webp',
    effect: 'Quái nhận Adaptation (giảm 30% sát thương nguyên tố vừa chịu).',
  },
  {
    name: 'Arcane',
    icon: '/poe/expedition/RemnantRuneArcane.webp',
    effect: 'Quái có thêm Energy Shield (30% / 60% máu) và nổ sóng gây choáng khi vỡ ES.',
  },
  {
    name: 'Toxic',
    icon: '/poe/expedition/RemnantRuneToxic.webp',
    effect: 'Quái gây Poison khi đánh trúng và tạo Toxic Volatiles khi chết.',
  },
  {
    name: 'Electrocuting',
    icon: '/poe/expedition/RemnantRuneElectrocuting.webp',
    effect: 'Quái thêm sát thương Sét, có thể gây Electrocute và để lại Shocked Ground.',
  },
  {
    name: 'Protective',
    icon: '/poe/expedition/RemnantRuneProtective.webp',
    effect: 'Quái định kỳ tạo khiên Verisium Proximity Shield.',
  },
  {
    name: 'Cyclonic',
    icon: '/poe/expedition/RemnantRuneCyclonic.webp',
    effect: 'Quái gây Armour Break, Exposure và Wither khi đánh trúng.',
  },
  {
    name: 'Vision',
    icon: '/poe/expedition/RemnantRuneVision.webp',
    effect: 'Quái phản Curse và có tỷ lệ phản Shock, Chill.',
  },
  {
    name: 'Tidal',
    icon: '/poe/expedition/RemnantRuneTidal.webp',
    effect: 'Remnant triệu hồi Tidal Waves.',
  },
  {
    name: 'Prismatic',
    icon: '/poe/expedition/RemnantRunePrismatic.webp',
    effect: 'Quái tăng kháng nguyên tố (+15% / +30%) và mọi sát thương đều gây Shock, Chill, Ignite.',
  },
  {
    name: 'Volcanic',
    icon: '/poe/expedition/RemnantRuneGasp.webp',
    effect: 'Quái thêm sát thương Lửa, mọi đòn đều gây Ignite và để lại Ignited Ground.',
  },
  {
    name: 'Moon',
    icon: '/poe/expedition/RemnantRuneMoon.webp',
    effect: 'Remnant triệu hồi Moon Beams.',
  },
  {
    name: 'Celestial',
    icon: '/poe/expedition/RemnantRuneCelestial.webp',
    effect: 'Quái có tỷ lệ phát nổ Lửa / Băng / Sét khi chết.',
  },
  {
    name: 'Rage',
    icon: '/poe/expedition/RemnantRuneEnrage.webp',
    effect: 'Quái định kỳ kích hoạt Enrage.',
  },
];

const ALL_RUNES = [
  ...RUNE_ROWS,
  ...REMAINING_PURPLE_RUNES.map((rune) => ({
    ...rune,
    tier: 'B',
    note: 'Rune tím còn lại',
    colorLabel: 'Tím',
    colorTone: 'purple',
  })),
  ...REMAINING_BLUE_RUNES.map((rune) => ({
    ...rune,
    tier: 'C',
    note: 'Rune xanh còn lại',
    colorLabel: 'Xanh',
    colorTone: 'blue',
  })),
];

function TierBadge({ tier, note }) {
  const style = TIER_STYLES[tier] || TIER_STYLES.B;
  return (
    <div className="flex flex-col items-start gap-1">
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold tracking-wide ${style}`}
      >
        {tier}
      </span>
      <span className="text-[11px] text-muted leading-snug">{note}</span>
    </div>
  );
}

function RumorTab() {
  return (
    <div>
      <div className="text-[12.5px] text-muted mb-2.5">
        Bảng xếp hạng ưu tiên Rumour ({RUMOR_ROWS.length} mục)
      </div>

      <div className="overflow-x-auto bg-panel2 border border-border rounded-xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted">
              <th className="py-2.5 px-3 font-medium w-[170px]">Hạng</th>
              <th className="py-2.5 px-3 font-medium w-[230px]">Dòng Rumour</th>
              <th className="py-2.5 px-3 font-medium w-[220px]">Đảo tương ứng</th>
              <th className="py-2.5 px-3 font-medium">Giá trị chính</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-[12.5px]">
            {RUMOR_ROWS.map((row) => (
              <tr key={`${row.tier}-${row.rumor}`} className="align-top hover:bg-panel/60">
                <td className="py-2.5 px-3">
                  <TierBadge tier={row.tier} note={row.note} />
                </td>
                <td className="py-2.5 px-3 font-medium text-text">{row.rumor}</td>
                <td className="py-2.5 px-3 text-text/90">{row.island}</td>
                <td className="py-2.5 px-3 text-muted leading-relaxed">{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RuneTab({ trackedRunes, onToggleRune, onClearRunes }) {
  const [query, setQuery] = useState('');
  const trackedSet = new Set(trackedRunes);
  const trackedCount = ALL_RUNES.filter((rune) => trackedSet.has(rune.name)).length;
  const trimmed = query.trim().toLowerCase();
  const visibleRunes = trimmed
    ? ALL_RUNES.filter((row) =>
        `${row.name} ${row.tier} ${row.note} ${row.colorLabel} ${row.effect}`
          .toLowerCase()
          .includes(trimmed)
      )
    : ALL_RUNES;

  return (
    <div>
      <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
        <div className="text-[12.5px] text-muted">
          Danh sách Rune (
          {trimmed ? `${visibleRunes.length}/${ALL_RUNES.length}` : ALL_RUNES.length} rune · Đã có{' '}
          <span className="text-text font-medium">{trackedCount}</span>/{ALL_RUNES.length})
        </div>
        <button
          type="button"
          onClick={onClearRunes}
          disabled={trackedCount === 0}
          className="flex-shrink-0 bg-transparent border border-border text-muted hover:text-text hover:border-accent/50 px-2.5 py-1 rounded-lg text-[12px] disabled:opacity-40"
        >
          Clear all
        </button>
      </div>

      <div className="flex items-center gap-2 flex-wrap mb-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm rune theo tên, hạng, màu hoặc tác dụng..."
          className="flex-1 min-w-[180px] bg-bg border border-border text-text px-2.5 py-1.5 rounded-lg text-[13px]"
        />
        {query ? (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="flex-shrink-0 bg-transparent border border-border text-muted hover:text-text hover:border-accent/50 px-2.5 py-1.5 rounded-lg text-[12.5px]"
          >
            Xoá
          </button>
        ) : null}
      </div>

      <div className="overflow-x-auto bg-panel2 border border-border rounded-xl">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-border text-[11px] uppercase tracking-wider text-muted">
              <th className="py-2.5 px-3 font-medium w-[44px] text-center">Có</th>
              <th className="py-2.5 px-3 font-medium w-[190px]">Hạng</th>
              <th className="py-2.5 px-3 font-medium w-[190px]">Tên Rune</th>
              <th className="py-2.5 px-3 font-medium w-[130px]">Màu / Loại</th>
              <th className="py-2.5 px-3 font-medium">Tác dụng &amp; Lý do ưu tiên</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-[12.5px]">
            {visibleRunes.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-6 px-3 text-center text-muted">
                  Không tìm thấy rune phù hợp.
                </td>
              </tr>
            ) : (
              visibleRunes.map((row) => {
                const colorStyle = RUNE_COLOR_STYLES[row.colorTone] || RUNE_COLOR_STYLES.blue;
                const checked = trackedSet.has(row.name);
                return (
                  <tr
                    key={row.name}
                    onClick={() => onToggleRune(row.name)}
                    className={`align-top cursor-pointer transition-colors ${
                      checked ? 'bg-accent/[0.08] hover:bg-accent/[0.12]' : 'hover:bg-panel/60'
                    }`}
                  >
                    <td className="py-2.5 px-3 text-center">
                      <input
                        type="checkbox"
                        checked={checked}
                        aria-label={`Đã có ${row.name}`}
                        onClick={(e) => e.stopPropagation()}
                        onChange={() => onToggleRune(row.name)}
                        className="mt-1 accent-accent cursor-pointer"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <TierBadge tier={row.tier} note={row.note} />
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-text">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-bg border border-border flex items-center justify-center flex-shrink-0 p-1">
                          <img
                            src={row.icon}
                            alt={`${row.name} Rune`}
                            width={24}
                            height={24}
                            className="w-6 h-6 object-contain"
                          />
                        </span>
                        <span>{row.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-medium whitespace-nowrap ${colorStyle}`}
                      >
                        {row.colorLabel}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-muted leading-relaxed">{row.effect}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ExpeditionPanel({ trackedRunes = [], onToggleRune, onClearRunes }) {
  const [tab, setTab] = useState('rumor');

  return (
    <>
      <div className="flex items-center gap-1.5 flex-wrap pb-2.5 mb-3 border-b border-border">
        {TABS.map((t) => {
          const active = t.id === tab;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-[12.5px] border ${
                active
                  ? 'bg-accent/[0.14] border-accent/30 text-text'
                  : 'border-transparent text-muted hover:text-text hover:bg-panel2'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'rumor' ? (
        <RumorTab />
      ) : (
        <RuneTab
          trackedRunes={trackedRunes}
          onToggleRune={onToggleRune}
          onClearRunes={onClearRunes}
        />
      )}
    </>
  );
}
