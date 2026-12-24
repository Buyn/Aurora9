import 'aframe';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ROOMS, type RoomId } from './ship/rooms.ts';
import './index.css';

const attrRoom = document.documentElement.dataset.room as RoomId | undefined;
const activeRoom: RoomId = attrRoom && ROOMS[attrRoom] ? attrRoom : 'bridge';

createRoot(document.getElementById('root')!).render(<App roomId={activeRoom} />);
