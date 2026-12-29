import { DoublesData } from '../lib/types';
import CornerIcon      from '../components/displays/CornerIcon';

const B: React.FC<{ children: React.ReactNode }> = ({ children }) =>
  <b style={{ color: "var(--accent-yellow)" }}>{children}</b>;

const DoublesSummary: React.FC<{ doubles: DoublesData }> = ({ doubles }) => {
  const {
    games, playtime, winrate, teammates, my_chars, nemesis,
    openings_per_kill, kill_count, apm,
  } = doubles;
  const percent = (n: number) => `${Math.floor(n * 1000)/10}%`;

  return (<div className="flex flex-col items-center justify-center w-full h-full relative"
    style={{fontSize: '1.3em'}}
  >
    <CornerIcon char_name={my_chars[0].name} place_left scale_down/>
    <div className="flex flex-col relative" style={{gap: '1.5em'}}>
      <span>
        You played <B>{games}</B> doubles games,<br/>
        <B>{Math.floor(playtime/60/60/60)}</B> hours of Melee,<br/>
        and won <B>{percent(winrate)}</B> of them.
      </span>
      <span>
        Averaging <B>{Math.floor(openings_per_kill * 10)/10}</B> openings per kill,<br/>
        you took <B>{kill_count}</B> stocks at <B>{Math.floor(apm)}</B> APM.
      </span>
      <span>
        You mostly played <B>{my_chars[0].name}</B>,<br/>
        winning <B>{percent(my_chars[0].winrate)}</B> of those.
      </span>
      <span>Your top teammate was <B>{teammates[0].name}</B>.</span>
      <span>
        You faced <B>{Object.keys(nemesis[0].names)[0]}</B> the most,<br/>
        winning <B>{percent(nemesis[0].winrate)}</B> of <B>{nemesis[0].games}</B> games.
      </span>
    </div>
  </div>);
};
export default DoublesSummary;
