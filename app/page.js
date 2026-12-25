'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { SubSidebar, SubItem, ContentPane } from '@/components/SubSidebar';
import { usePoeData } from '@/lib/usePoeData';
import { FALLBACK_LEAGUES, extractStatFilters } from '@/lib/poe';
import TradePanel from '@/components/TradePanel';
import EnchantNotablePanel from '@/components/EnchantNotablePanel';
import SkillGemPanel from '@/components/SkillGemPanel';
import SocketPanel from '@/components/SocketPanel';
import ExchangePanel from '@/components/ExchangePanel';
import ExpeditionPanel from '@/components/ExpeditionPanel';
import TabletPanel from '@/components/TabletPanel';
import WaystonePanel from '@/components/WaystonePanel';
import LeaguePanel from '@/components/LeaguePanel';
import SystemPanel from '@/components/SystemPanel';
import { getPoe2Leagues, getStatTexts } from '@/lib/poeClientApi';

const SECTIONS = [
  { id: 'trade', label: 'Trade', desc: 'Saved searches & Addition groups', icon: '⇄' },
  {
    id: 'enchant-notable',
    label: 'Enchant Notable',
    desc: 'Combine notable enchants into one count group',
    icon: '✦',
  },
  {
    id: 'skill-gem',
    label: 'Skill Gem',
    desc: 'Build skill gem level, quality and socket filters',
    icon: '◈',
  },
  {
    id: 'socket',
    label: 'Socket',
    desc: 'Filter gear by socketed Runes, Soul Cores, Idols',
    icon: '◎',
  },
  { id: 'exchange', label: 'Exchange', desc: 'Cost list, duo and triple cycles', icon: '⇅' },
  { id: 'expedition', label: 'Expedition', desc: 'Rumor & Rune priority tiers', icon: '❖' },
  { id: 'tablet', label: 'Tablet', desc: 'Precursor Tablet prefix & suffix regex builder', icon: '◫' },
  { id: 'waystone', label: 'Waystone', desc: 'Waystone prefix & suffix regex builder & trade search', icon: '⬡' },
  { id: 'league', label: 'League', desc: 'Trade league', icon: '◍' },
  { id: 'system', label: 'System', desc: 'Export / import data', icon: '⛁' },
];

export default function PoePage() {
  // One hook instance per page: two would each read-modify-write the same
  // localStorage key, so one could clobber the other's writes.
  const {
    ready,
    tradeConfigs,
    makerGroups,
    exchangeCosts,
    duoGroups,
    tripleGroups,
    socketFavorites,
    expeditionRunes,
    waystoneRatings,
    poeLeague,
    addTradeConfig,
    updateTradeConfig,
    removeTradeConfig,
    addMakerGroup,
    removeMakerGroup,
    addExchangeCost,
    updateExchangeCost,
    removeExchangeCost,
    addDuoGroup,
    updateDuoGroup,
    removeDuoGroup,
    addTripleGroup,
    updateTripleGroup,
    removeTripleGroup,
    toggleSocketFavorite,
    toggleExpeditionRune,
    clearExpeditionRunes,
    setWaystoneRating,
    setPoeLeague,
    replacePoeData,
  } = usePoeData();

  const [activeId, setActiveId] = useState(SECTIONS[0].id);
  const [leagues, setLeagues] = useState(FALLBACK_LEAGUES);
  const [leagueError, setLeagueError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [statTexts, setStatTexts] = useState({});
  const fetched = useRef(false);
  // Ids already resolved or in flight. `null` marks one the trade API doesn't
  // know, so it isn't retried; a failed request releases its ids instead.
  const statIds = useRef(new Set());

  const active = SECTIONS.find((s) => s.id === activeId) || SECTIONS[0];

  const refreshLeagues = useCallback(async () => {
    setRefreshing(true);
    const res = await getPoe2Leagues();
    if (res.ok) {
      setLeagues(res.leagues);
      setLeagueError('');
    } else {
      setLeagueError(res.reason);
    }
    setRefreshing(false);
  }, []);

  // Only on opening the tab (not on page load), and once — switching away and
  // back reuses the cached list until Update is pressed.
  useEffect(() => {
    if (activeId !== 'league' || fetched.current) return;
    fetched.current = true;
    refreshLeagues();
  }, [activeId, refreshLeagues]);

  // Stat names come from the trade API, so they're resolved server-side, only
  // while the Trade tab is open, and only for ids not already asked for.
  useEffect(() => {
    if (activeId !== 'trade') return;

    const wanted = [];
    for (const config of tradeConfigs) {
      for (const filter of extractStatFilters(config.payload)) {
        if (!statIds.current.has(filter.id)) {
          statIds.current.add(filter.id);
          wanted.push(filter.id);
        }
      }
    }
    if (wanted.length === 0) return;

    getStatTexts(wanted).then((res) => {
      if (res.ok) {
        setStatTexts((prev) => ({ ...prev, ...res.texts }));
      } else {
        // Let a later visit retry rather than stranding these on raw ids.
        for (const id of wanted) statIds.current.delete(id);
      }
    });
  }, [activeId, tradeConfigs]);

  return (
    <>
      <SubSidebar title="POE Tools">
        {SECTIONS.map((s) => (
          <SubItem
            key={s.id}
            active={s.id === active.id}
            onClick={() => setActiveId(s.id)}
            label={s.label}
            sub={s.desc}
            icon={
              <span className="w-[22px] h-[22px] rounded-[6px] flex items-center justify-center text-[11px] flex-shrink-0 mt-0.5 bg-accent/20 text-accent">
                {s.icon}
              </span>
            }
          />
        ))}
      </SubSidebar>

      <ContentPane>
        <div className="bg-panel border border-border rounded-card px-4.5 pt-4.5 pb-4.5">
          <div className="mb-3">
            <div className="text-[15px] font-semibold">{active.label}</div>
            <div className="text-[12.5px] text-muted mt-0.5">
              {active.id === 'league'
                ? `Selected: ${poeLeague}`
                : active.id === 'trade' ||
                    active.id === 'enchant-notable' ||
                    active.id === 'skill-gem' ||
                    active.id === 'socket' ||
                    active.id === 'tablet' ||
                    active.id === 'waystone'
                  ? `${active.desc} — run against ${poeLeague}`
                  : active.desc}
            </div>
          </div>

          {activeId === 'trade' && (
            <TradePanel
              ready={ready}
              configs={tradeConfigs}
              makerGroups={makerGroups}
              league={poeLeague}
              statTexts={statTexts}
              onAdd={addTradeConfig}
              onUpdate={updateTradeConfig}
              onRemove={removeTradeConfig}
              onAddMakerGroup={addMakerGroup}
              onRemoveMakerGroup={removeMakerGroup}
            />
          )}

          {activeId === 'enchant-notable' && <EnchantNotablePanel league={poeLeague} />}

          {activeId === 'skill-gem' && <SkillGemPanel league={poeLeague} />}

          {activeId === 'socket' && (
            <SocketPanel
              league={poeLeague}
              favorites={socketFavorites}
              onToggleFavorite={toggleSocketFavorite}
            />
          )}

          {activeId === 'exchange' && (
            <ExchangePanel
              ready={ready}
              costs={exchangeCosts}
              duoGroups={duoGroups}
              tripleGroups={tripleGroups}
              onAddCost={addExchangeCost}
              onUpdateCost={updateExchangeCost}
              onRemoveCost={removeExchangeCost}
              onAddDuo={addDuoGroup}
              onUpdateDuo={updateDuoGroup}
              onRemoveDuo={removeDuoGroup}
              onAddTriple={addTripleGroup}
              onUpdateTriple={updateTripleGroup}
              onRemoveTriple={removeTripleGroup}
            />
          )}

          {activeId === 'expedition' && (
            <ExpeditionPanel
              trackedRunes={expeditionRunes}
              onToggleRune={toggleExpeditionRune}
              onClearRunes={clearExpeditionRunes}
            />
          )}

          {activeId === 'tablet' && <TabletPanel league={poeLeague} />}

          {activeId === 'waystone' && (
            <WaystonePanel
              league={poeLeague}
              ratings={waystoneRatings}
              onRate={setWaystoneRating}
            />
          )}

          {activeId === 'league' && (
            <LeaguePanel
              leagues={leagues}
              league={poeLeague}
              onSelect={setPoeLeague}
              refreshing={refreshing}
              error={leagueError}
              onRefresh={refreshLeagues}
            />
          )}

          {activeId === 'system' && (
            <SystemPanel
              ready={ready}
              tradeConfigs={tradeConfigs}
              makerGroups={makerGroups}
              exchangeCosts={exchangeCosts}
              duoGroups={duoGroups}
              tripleGroups={tripleGroups}
              socketFavorites={socketFavorites}
              waystoneRatings={waystoneRatings}
              poeLeague={poeLeague}
              onReplace={replacePoeData}
            />
          )}
        </div>
      </ContentPane>
    </>
  );
}
