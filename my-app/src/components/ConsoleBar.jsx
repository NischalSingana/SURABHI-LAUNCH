import './ConsoleBar.css';

/** The team's screen, before the launch: is it in sync, and is its sound on? */
export default function ConsoleBar({ server, soundOn, onSound }) {
  return (
    <div className="console">
      <p role="status">
        <span className="console__lamp" data-on={server.online || undefined} />
        {server.online
          ? `In sync. ${server.screens} ${server.screens === 1 ? 'screen' : 'screens'} connected.`
          : 'Not connected. Trying again.'}
      </p>
      {soundOn ? <p>Sound is on</p> : <button type="button" onClick={onSound}>Turn on sound</button>}
    </div>
  );
}
