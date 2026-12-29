import { CSSTransition } from 'react-transition-group';
import { DoublesData }   from '../../lib/types';
import AnimatedText      from '../AnimatedText';
import BarChart          from './BarChart';
import CornerIcon        from './CornerIcon';

interface Props {
  doubles: DoublesData;
  main_progress: number;
  current_year: number;
};

const highlight = { color: "var(--accent-yellow)" };

export const DoublesDisplay: React.FC<Props> = ({ doubles, main_progress, current_year }) => {
  const partial_progress = main_progress % 100;
  const { games, playtime, winrate, teammates, my_chars } = doubles;
  const hours = Math.floor(playtime/60/60/60);

  return (<>
    <CSSTransition
      in={partial_progress <= 90}
      timeout={500}
      classNames="slideanimation"
      unmountOnExit
    >
      <div className="flex flex-col relative w-full h-full">
        {/* The text's wrapper is positioned, so it's drawn over this */}
        <CornerIcon char_name={my_chars[0].name} place_left/>
        <div className="flex flex-col relative">
          <div style={{marginBottom: '6.5em'}}></div>
          <AnimatedText content={`And in ${current_year}, you didn't always fight alone.`} inProp={partial_progress >= 5} />
          <AnimatedText content={<span>
            You played <span style={highlight}><b>{games}</b></span> doubles games,
            <br/>
            {hours > 0 && (<>over <span style={highlight}><b>{hours}</b></span> {hours === 1 ? 'hour' : 'hours'}, </>)}
            and won <span style={highlight}><b>{Math.floor(winrate * 1000)/10}%</b></span> of them.
          </span>} inProp={partial_progress >= 15} />
          <div style={{marginBottom: '1.5em'}}></div>
          <AnimatedText
            content={teammates.length > 1 ? "Your go-to teammates:" : "Your partner in crime:"}
            inProp={partial_progress >= 30}
          />
          <div style={{marginBottom: '1.5em'}}></div>
          {partial_progress >= 40 && (<BarChart data={teammates}/>)}
          <AnimatedText content={<span>
            You mostly played <span style={highlight}><b>{my_chars[0].name}</b></span>
            {' '}({my_chars[0].games} games)
          </span>} inProp={partial_progress >= 65} />
        </div>
      </div>
    </CSSTransition>
  </>);
};
