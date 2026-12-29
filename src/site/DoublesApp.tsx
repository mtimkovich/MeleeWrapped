// The standalone doubles-only site. Nothing here talks to a server
import { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import '../App.css';
import background             from '../images/background.gif';
import vidbg                  from '../images/vidbg.jpeg';
import Header                 from '../components/Header';
import Footer                 from '../components/Footer';
import AboutModal             from '../components/AboutModal';
import MusicPlayer            from '../components/MusicPlayer';
import StepDisplay            from '../components/StepDisplay';
import SlpFilesProcessor      from '../components/SlpFilesProcessor';
import CodeInput              from '../components/CodeInput';
import StartConfirmation      from '../components/StartConfirmation';
import { DoublesDisplay }     from '../components/displays/DoublesDisplay';
import { DetailsDisplay }     from '../components/displays/Details';
import { CharsDisplay }       from '../components/displays/CharsDisplay';
import { MusDisplay }         from '../components/displays/MusDisplay';
import { StagesDisplay }      from '../components/displays/StagesDisplay';
import { NemesisDisplay }     from '../components/displays/NemesisDisplay';
import DoublesSummary         from './DoublesSummary';
import { getDoublesData }     from '../lib/doubles';
import { screenshotAndCopy }  from '../lib/utils';
import { current_year }       from '../lib/year';
import { Result, DoublesResult } from '../lib/types';

const NUM_SLIDES = 6;
const END = NUM_SLIDES * 100;

const DoublesApp = () => {
  const [ results, setResults ]   = useState<Array<Result>>([]);
  const [ codes, setCodes ]       = useState<Array<string>>([]);
  const [ name, setName ]         = useState('');
  const [ started, setStarted ]   = useState(false);
  const [ progress, setProgress ] = useState(0);
  const [ muted, setMuted ]       = useState(false);
  const [ open_modal, setModal ]  = useState(false);
  const [ image_url, setImageUrl ] = useState('');
  const card_ref = useRef<HTMLDivElement>(null);

  const data = useMemo(() => codes.length ?
    getDoublesData(results.filter((r): r is DoublesResult => !!r.doubles), codes) : null
  , [results, codes]);
  const no_doubles = results.length > 0 &&
    (!results.some(r => r.doubles) || (codes.length > 0 && !data));
  const playing = started && progress < END;
  const done = started && progress >= END;
  const slide = Math.floor(progress / 100);

  // Make the downloadable image from the summary at the end
  useEffect(() => {
    if (!done) return;
    const timeout = setTimeout(async () => {
      const blob = card_ref.current && await screenshotAndCopy(card_ref.current, false);
      if (blob) setImageUrl(URL.createObjectURL(blob));
    }, 1000);
    return () => { clearTimeout(timeout); setImageUrl(''); };
  }, [done]);

  // Skip to the end of this slide, or go back to its start (or the one before)
  const skip = useCallback(() => setProgress(p => Math.min(Math.floor(p / 100) * 100 + 90, END)), []);
  const rewind = useCallback(() => setProgress(p => {
    const current = Math.min(Math.floor(p / 100), NUM_SLIDES - 1);
    return (p % 100 < 20 && current > 0 && p < END ? current - 1 : current) * 100;
  }), []);

  const content = () => {
    if (no_doubles) return (<div style={{margin: '2em', fontSize: '1.4em'}}>
      I found no {current_year} doubles games of yours in those files.
    </div>);
    if (!results.length) return <SlpFilesProcessor setFullResults={setResults}/>;
    if (!data) return <CodeInput results={results} setCodes={setCodes} setName={setName}/>;
    if (!started) return <StartConfirmation setStarted={setStarted} name={name}/>;

    return (<div className="flex flex-grow relative" style={{width: '100%', height: '100%'}}>
      {playing && <StepDisplay main_progress={progress} number_steps={NUM_SLIDES} setMainProgress={setProgress}/>}
      {playing && <MusicPlayer step={slide} muted={muted}/>}
      <div className="flex flex-col flex-grow" style={{width: '100%', height: '100%'}}>
        {
          (slide === 0 && <DoublesDisplay doubles={data} main_progress={progress} current_year={current_year}/>) ||
          (slide === 1 && <DetailsDisplay data={data} prev_year_data={null} main_progress={progress} current_year={current_year} neutral_subject="Your team"/>) ||
          (slide === 2 && <CharsDisplay data={data} prev_year_data={null} main_progress={progress}/>) ||
          (slide === 3 && <MusDisplay data={data} prev_year_data={null} main_progress={progress} current_year={current_year}/>) ||
          (slide === 4 && <StagesDisplay data={data} prev_year_data={null} main_progress={progress}/>) ||
          (slide === 5 && <NemesisDisplay data={data} prev_year_data={null} main_progress={progress} current_year={current_year}/>) ||
          <DoublesSummary doubles={data}/>
        }
        <div className="absolute" onClick={rewind} style={{width: "50%", height: "100%", cursor: "pointer"}}></div>
        <div className="absolute" onClick={skip} style={{width: "50%", height: "100%", left: '50%', cursor: 'pointer'}}></div>
      </div>
    </div>);
  };

  return (<div className="App" style={{backgroundImage: `url(${background})`, backgroundSize: 'cover'}}>
    <Header setOpenModal={setModal} muted={muted} setMuted={setMuted}/>
    <div className="App-body">
      {!started && <div className="subtitle">Explore your {current_year} Melee doubles</div>}
      <div className="screenshot-area" ref={card_ref}>
        <div className="content relative" style={{
          height: !started ? '18em' : 'calc(32em * 16 / 9)',
          width: '32em',
          maxHeight: '70vh', // Leave room for the title and download button
        }}>
          <div className="flex flex-grow flex-col items-center justify-center" style={{
            overflow: 'hidden', width: '100%', backgroundImage: `url(${vidbg})`, backgroundSize: 'cover',
          }}>
            {content()}
          </div>
        </div>
      </div>
      {done && image_url && <a className="code-btn" href={image_url} download="slippi-doubles.png" style={{marginTop: '1em'}}>
        Download image
      </a>}
    </div>
    <Footer/>
    <AboutModal open={open_modal} setOpen={setModal}/>
  </div>);
};
export default DoublesApp;
