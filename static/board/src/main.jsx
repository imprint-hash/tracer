import { createRoot } from 'react-dom/client';
import { view } from '#bridge';
import { App } from './App.jsx';
import { ComplaintPanel } from './ComplaintPanel.jsx';
import './style.css';

const root = createRoot(document.getElementById('root'));
view.getContext().then((ctx) => {
  const issueKey = ctx.extension?.type === 'jira:issueContext' ? ctx.extension.issue?.key : null;
  document.body.dataset.place = issueKey ? 'issue' : 'page';
  root.render(issueKey ? <ComplaintPanel issueKey={issueKey} /> : <App />);
});
