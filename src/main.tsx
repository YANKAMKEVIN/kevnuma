import { render } from 'preact';
import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/fredoka/latin-500.css';
import '@fontsource/fredoka/latin-600.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/composants.css';
import './styles/ecrans.css';
import './styles/seance.css';
import './styles/parent.css';
import { App } from './app/App';
import { browserStore, load } from './save/storage';

const store = browserStore();
const e2e = new URLSearchParams(location.search).has('e2e');
render(<App store={store} initial={load(store)} deterministic={e2e} />, document.getElementById('app')!);

if ('serviceWorker' in navigator && import.meta.env.PROD && !e2e) {
  void import('virtual:pwa-register').then(({ registerSW }) => registerSW({ immediate: true }));
}
