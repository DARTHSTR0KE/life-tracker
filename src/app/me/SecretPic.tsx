import { Face } from '../../characters/Person';
import { Icon } from '../../components/Icon';
import * as p from '../../scenes/props';
import css from './me.module.css';

/** A small drawing for each secret: [drawing, x, y, scale]. The rest show Ro's face. */
const PICS: Record<string, [string, number, number, number]> = {
  painted_egg: [p.paintedEgg(0, 206), 24, 6, 1],
  two_am_visitor: [p.ufo(), 25, 24, 0.9],
  jet_ski_dog: [p.jetDog(), 6, 40, 0.5],
  secret_station: [p.convertible(), 2, 44, 0.16],
  alligator_hat: [p.gator(1), 4, 42, 0.5],
  thread_spider: [p.spider(10), 25, 4, 1.6],
  photo_of_the_day: ['<rect x="-15" y="-18" width="30" height="36" rx="2" fill="#EAFBFF"/><path d="M-12,-15h24v23h-24z" fill="#1FA9C6"/><circle cx="0" cy="-4" r="6" fill="#F4C7A0"/>', 25, 28, 1],
  ledge_pizza: [p.pizza(), 25, 34, 1],
  briefcase: [p.briefcase(), 25, 42, 1],
  scan_mode: ['<circle r="15" fill="none" stroke="#E7A85A" stroke-width="3"/><path d="M0,-8 V0 L6,4" fill="none" stroke="#E7A85A" stroke-width="2.6"/>', 25, 27, 1],
  laser_hallway: ['<path d="M-25,-14 L25,8 M-25,8 L25,-14 M-25,20 L25,14" stroke="#FF5A4A" stroke-width="2.4"/>', 25, 27, 1],
  getaway_car: [p.coupe(), 2, 44, 0.16],
};

export function SecretPic({ code, found }: { code: string; found: boolean }) {
  const pic = PICS[code];
  return (
    <span className={css.pic} aria-hidden>
      {!found ? <Icon name="search" size={20} /> : pic ? <svg width="50" height="54" viewBox="0 0 50 54" dangerouslySetInnerHTML={{ __html: `<g transform="translate(${pic[1]} ${pic[2]}) scale(${pic[3]})">${pic[0]}</g>` }} /> : <Face size={50} mood="wow" />}
    </span>
  );
}
