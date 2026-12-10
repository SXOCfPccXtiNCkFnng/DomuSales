import { VideoStudio, type VideoProduct } from '@/components/painel/VideoStudio';
import { currentAccount } from '@/lib/auth/session';
import { getAccountProducts } from '@/lib/painel/queries';
import { NO_IMAGE } from '@/lib/store/queries';
import { getVideoState } from '@/lib/video/queries';

export default async function VideosPage() {
  const account = await currentAccount();
  const [state, products] = await Promise.all([getVideoState(account), getAccountProducts(account)]);
  // Venda presencial não é um produto para mostrar no vídeo.
  const list: VideoProduct[] = products
    .filter((p) => p.channel !== 'PRESENCIAL')
    .map((p) => ({ id: p.id, title: p.title, image: p.image && p.image !== NO_IMAGE ? p.image : '', channel: p.channel }));
  return <VideoStudio state={state} products={list} demo={!account} />;
}
