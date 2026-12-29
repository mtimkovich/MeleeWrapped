import React, {
  useState,
  useEffect,
  useCallback,
}                    from 'react';
import { CleanData } from '../lib/types';
import {
  sendToGcp,
}                    from '../lib/utils';
import StepDisplay   from './StepDisplay';
import MusicPlayer   from './MusicPlayer';
import {
  PlayTimeDisplay,
  DetailsDisplay,
  CharsDisplay,
  MusDisplay,
  StagesDisplay,
  NemesisDisplay,
  DoublesDisplay,
  CompleteDisplay,
}                    from './displays/index';
import sadcat        from '../images/sad.jpg';

interface ResultsDisplayProps {
  data: CleanData,
  prev_year_data: CleanData | null,
  slippigg_elo: number | null,
  codes: Array<string>;
  setDone: (done: boolean) => void;
  name: string;
  already_sent: boolean;
  muted: boolean;
  current_year: number;
}

const SINGLES_SLIDES = ['playtime', 'details', 'chars', 'mus', 'stages', 'nemesis'];
// Which of MusicPlayer's steps to play on each slide
const SLIDE_MUSIC: { [slide: string]: number } = {
  playtime: 0, details: 1, chars: 2, mus: 3, stages: 4, nemesis: 5, doubles: 5,
};

const ResultsDisplay: React.FC<ResultsDisplayProps> = ({
  data,
  prev_year_data,
  slippigg_elo,
  codes,
  setDone,
  name,
  already_sent,
  muted,
  current_year,
}) => {
  const [ main_progress, setMainProgress ] = useState<number>(0);
  const step = Math.floor(main_progress / 100);
  const slides = [
    ...(data?.games ? SINGLES_SLIDES : []),
    ...(data?.doubles ? ['doubles'] : []),
  ];
  const number_steps = slides.length;
  const slide = slides[step];

  // Mark ending & send to GCP
  useEffect(() => {
    if (main_progress === 100*number_steps) {
      setDone(true);
      if (!already_sent) {
        sendToGcp(data, codes, name, current_year.toString());
      }
    }
  }, [main_progress, number_steps, setDone, data, codes, name, already_sent, current_year]);

  const forwardVideo = useCallback(() => {
    setMainProgress(main_progress => {
      const step = Math.floor(main_progress / 100);
      return step*100 + 90;
    });
  }, [setMainProgress]);
  const rewindVideo = useCallback(() => {
    setMainProgress(main_progress => {
      const step = Math.floor(main_progress / 100);
      const relative_progress = main_progress % 100;
      if (relative_progress < 20 && step > 0) {
        return (step-1)*100;
      }
      return step*100;
    });
  }, [setMainProgress]);

  // If no data, display error
  if (!data) return (
    <div style={{textAlign: 'center'}}>
      There was an error processing your data :(<br/>
      <img src={sadcat} alt="sad cat" style={{width: '10em', margin: '1em auto'}}/>
      Could you send your replays to carlos@marah.dev?
    </div>
  );

  return (<div
    className="flex flex-grow relative"
    style={{ width: '100%', height: '100%' }}
  >
    {step < number_steps && (<StepDisplay main_progress={main_progress} number_steps={number_steps} setMainProgress={setMainProgress}/>)}
    {step < number_steps && (<MusicPlayer step={SLIDE_MUSIC[slide]} muted={muted}/>)}
    <div
      className="flex flex-col flex-grow"
      style={{ width: '100%', height: '100%' }}
    >
      {
        (slide === 'playtime' && <PlayTimeDisplay data={data} prev_year_data={prev_year_data} main_progress={main_progress} current_year={current_year}/>) ||
        (slide === 'details' && <DetailsDisplay data={data} prev_year_data={prev_year_data} main_progress={main_progress} current_year={current_year}/>) ||
        (slide === 'chars' && <CharsDisplay data={data} prev_year_data={prev_year_data} main_progress={main_progress}/>) ||
        (slide === 'mus' && <MusDisplay data={data} prev_year_data={prev_year_data} main_progress={main_progress} current_year={current_year}/>) ||
        (slide === 'stages' && <StagesDisplay data={data} prev_year_data={prev_year_data} main_progress={main_progress}/>) ||
        (slide === 'nemesis' && <NemesisDisplay data={data} prev_year_data={prev_year_data} main_progress={main_progress} current_year={current_year}/>) ||
        (slide === 'doubles' && <DoublesDisplay doubles={data.doubles!} main_progress={main_progress} current_year={current_year}/>) ||
        (<CompleteDisplay data={data} slippigg_elo={slippigg_elo}/>)
      }
      <div className="absolute" onClick={rewindVideo} style={{width: "50%", height: "100%", cursor: "pointer"}}></div>
      <div className="absolute" onClick={forwardVideo} style={{width: "50%", height: "100%", left: '50%', cursor: 'pointer'}}></div>
    </div>
  </div>);
};
export default ResultsDisplay;
