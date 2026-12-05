import { useMemo, useState } from 'react';
import { Celebration, theme } from '@kit';
import { Pizza, RoofDots, TokenArt, WORLD, type Pose } from './art';
import { cameraX, pizzaPlace, squareLeft, tokenSpot, trackLayout, type Size } from './layout';
import { PLAYER_COUNT, type Player, type RaceState } from './race';
import { Spinner } from './Spinner';
import { Token } from './Token';

/** What the race's ending looks like: the winner flips onto the pizza, then everyone munches. */
export type FinaleStep = 'none' | 'jump' | 'munch';

export interface BoardProps {
  state: RaceState;
  /** Dice-style dots under the numerals (level 1). */
  dots: boolean;
  photos: readonly string[];
  stage: Size;
  calm: boolean;
  finale: FinaleStep;
  onSpin: (player: number) => void;
  onSpun: (player: number) => void;
  onHop: (player: number) => void;
  onLanded: (player: number, square: number) => void;
}

interface Pop {
  id: number;
  square: number;
  x: number;
  y: number;
}

/** The spinner size and where the two spinners sit at the top of the screen. */
export function hudLayout(stage: Size) {
  const size = Math.round(
    Math.min(240, Math.max(150, Math.min(stage.height * 0.27, stage.width * 0.2))),
  );
  const top = Math.round(Math.max(12, stage.height * 0.025));
  return {
    size,
    top,
    centers: [Math.round(stage.width * 0.27), Math.round(stage.width * 0.73)],
  };
}

/** Where a player's token is drawn: side by side on a shared square; at the end, by the pizza. */
function displaySquare(state: RaceState, player: number, finale: FinaleStep): number {
  const square = state.players[player]?.square ?? 0;
  if (finale === 'none' || state.phase.name !== 'finished') return square;
  return player === state.phase.winner ? state.config.squares : state.config.squares - 1;
}

function poseOf(state: RaceState, player: number, finale: FinaleStep): Pose {
  const { phase } = state;
  if (phase.name === 'finished' && finale !== 'none') {
    if (finale === 'munch') return 'munch';
    return player === phase.winner ? 'win' : 'hop';
  }
  if (phase.name === 'hopping' && phase.airborne && player === state.active) return 'hop';
  return 'idle';
}

export function Board(props: BoardProps) {
  const { state, dots, photos, stage, calm, finale } = props;
  const { config, phase, players } = state;
  const layout = useMemo(() => trackLayout(config.squares, stage), [config.squares, stage]);
  const hud = hudLayout(stage);
  const pizza = pizzaPlace(layout);
  const [pops, setPops] = useState<Pop[]>([]);

  const squares = players.map((_, i) => displaySquare(state, i, finale));
  const turnOwner = phase.name === 'nextTurn' ? (state.active + 1) % PLAYER_COUNT : state.active;
  const following = squares[turnOwner] ?? 0;
  const lookahead =
    phase.name === 'hopping' && turnOwner === state.active ? phase.remaining : config.spinnerMax;
  const camera =
    phase.name === 'finished'
      ? cameraX(layout, stage.width, config.squares, config.squares - 1, 0)
      : cameraX(layout, stage.width, following, squares[1 - turnOwner] ?? 0, lookahead);

  const landed = (player: number, square: number) => {
    if (phase.name === 'hopping' && player === state.active) {
      const spot = tokenSpot(layout, square, 0);
      setPops((list) => [
        ...list.slice(-2),
        { id: Date.now() + player, square, x: spot.x, y: spot.y - layout.token.height },
      ]);
    }
    props.onLanded(player, square);
  };

  const roofs = Array.from({ length: config.squares }, (_, i) => i + 1);
  const lit = new Set(pops.map((pop) => pop.square));
  const ringPlayer = phase.name === 'finished' ? phase.winner : turnOwner;

  return (
    <div className="nr-board">
      <div
        className="nr-track"
        style={{ width: layout.width, transform: `translateX(${-camera}px)` }}
        data-scrolls={layout.scrolls}
      >
        <div
          className="nr-platform"
          data-square={0}
          style={{ left: squareLeft(layout, 0), width: layout.platform, top: layout.roofTop }}
        >
          <svg className="nr-platform__arrows" viewBox="0 0 60 30" aria-hidden="true">
            <path
              d="M8 4 L22 15 L8 26 M30 4 L44 15 L30 26"
              fill="none"
              stroke={WORLD.numeral}
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        {roofs.map((square) => (
          <div
            key={square}
            className="nr-roof"
            data-square={square}
            data-lit={lit.has(square)}
            style={{
              left: squareLeft(layout, square),
              width: layout.roof + (square === config.squares ? layout.tail : 0),
              top: layout.roofTop,
              background: square % 2 ? WORLD.roofA : WORLD.roofB,
              ['--nr-ledge' as string]: square % 2 ? WORLD.ledgeA : WORLD.ledgeB,
            }}
          >
            <div className="nr-roof__sign" style={{ width: layout.roof - 10 }}>
              <span
                className="nr-roof__numeral"
                style={{ fontSize: layout.numeral, fontFamily: theme.font.letters }}
              >
                {square}
              </span>
              {dots && <RoofDots count={square} width={layout.roof - 16} />}
            </div>
          </div>
        ))}
        <div
          className="nr-pizza"
          style={{ left: pizza.left, top: pizza.top, width: layout.pizza.width }}
        >
          <Pizza />
        </div>
        {players.map((player: Player, i) => {
          const square = squares[i] ?? 0;
          const shared = squares.filter((s) => s === square).length > 1;
          const spot = tokenSpot(layout, square, shared ? (i === 0 ? -1 : 1) : 0);
          const hoppable =
            phase.name === 'hopping' &&
            i === state.active &&
            !player.robot &&
            phase.remaining > phase.queued;
          return (
            <Token
              key={i}
              player={i}
              token={player.token}
              photos={photos}
              square={player.square}
              displaySquare={square}
              spot={spot}
              width={layout.token.width}
              height={layout.token.height}
              hopHeight={layout.hopHeight}
              pose={poseOf(state, i, finale)}
              active={i === turnOwner && phase.name !== 'finished'}
              hoppable={hoppable}
              pulsing={hoppable && !(phase.name === 'hopping' && phase.airborne)}
              calm={calm}
              onTap={() => props.onHop(i)}
              onLanded={(at) => landed(i, at)}
            />
          );
        })}
        {pops.map((pop) => (
          <div
            key={pop.id}
            className="nr-pop"
            data-pop={pop.square}
            style={{
              left: pop.x,
              top: pop.y,
              fontSize: Math.round(layout.numeral * 1.45),
              fontFamily: theme.font.letters,
            }}
            onAnimationEnd={() => setPops((list) => list.filter((p) => p.id !== pop.id))}
          >
            {pop.square}
          </div>
        ))}
      </div>

      {finale !== 'none' && (
        <Celebration
          key={state.race}
          size="big"
          at={{ x: pizza.center - camera, y: pizza.surface - layout.token.height / 2 }}
        />
      )}
      <div
        className="nr-ring"
        data-ring={ringPlayer}
        data-waiting={phase.name === 'ready'}
        style={{
          width: hud.size + 34,
          height: hud.size + 34,
          transform: `translate(${(hud.centers[ringPlayer] ?? 0) - (hud.size + 34) / 2}px, ${hud.top - 17}px)`,
        }}
      />
      {players.map((player, i) => {
        const active = i === state.active;
        const hopping = phase.name === 'hopping' && active;
        return (
          <div
            key={i}
            className="nr-hud-spinner"
            style={{ left: (hud.centers[i] ?? 0) - hud.size / 2, top: hud.top }}
          >
            <Spinner
              player={i}
              max={config.spinnerMax}
              size={hud.size}
              face={<TokenArt token={player.token} photos={photos} head />}
              result={player.lastSpin}
              spinning={phase.name === 'spinning' && active}
              spinKey={`${state.race}:${state.turn}`}
              used={hopping ? phase.hops - phase.remaining : (player.lastSpin ?? 0)}
              dim={phase.name === 'finished' ? i !== phase.winner : i !== turnOwner}
              waiting={phase.name === 'ready' && active && !player.robot}
              calm={calm}
              onTap={player.robot ? undefined : () => props.onSpin(i)}
              onStopped={() => props.onSpun(i)}
            />
          </div>
        );
      })}
    </div>
  );
}
