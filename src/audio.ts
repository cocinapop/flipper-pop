import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import type { MusicMode } from './types';

const SFX_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_rock.mp3',
  bgm_service: 'assets/audio/bgm_service.mp3',
  bgm_tv_menu: 'assets/audio/bgm_tv_menu.mp3',
  bgm_future: 'assets/audio/bgm_future.mp3',
  bgm_night: 'assets/audio/bgm_night.mp3',
  bgm_urgent: 'assets/audio/bgm_urgent.mp3',
  flipper_up: 'assets/audio/flipper_up.wav',
  flipper_down: 'assets/audio/flipper_down.wav',
  bumper_hit: 'assets/audio/bumper_hit.wav',
  slingshot: 'assets/audio/slingshot.wav',
  plunger_launch: 'assets/audio/plunger_launch.wav',
  target_hit: 'assets/audio/target_hit.wav',
  ramp_roll: 'assets/audio/ramp_roll.wav',
  cart_hit: 'assets/audio/cart_hit.wav',
  sizzle: 'assets/audio/sizzle.wav',
  cook_pan_clang: 'assets/audio/cook_pan_clang.wav',
  cook_knife_chop: 'assets/audio/cook_knife_chop.wav',
  cook_fryer_pop: 'assets/audio/cook_fryer_pop.wav',
  cook_bell_ding: 'assets/audio/cook_bell_ding.wav',
  ramp_steam_whoosh: 'assets/audio/ramp_steam_whoosh.wav',
  ramp_rail_clatter: 'assets/audio/ramp_rail_clatter.wav',
  ramp_pan_slide: 'assets/audio/ramp_pan_slide.wav',
  recipe_complete: 'assets/audio/recipe_complete.wav',
  drain: 'assets/audio/drain.wav',
  extra_ball: 'assets/audio/extra_ball.wav',
  coin_insert: 'assets/audio/coin_insert.wav',
  power_up: 'assets/audio/power_up.wav',
  chef_ingredient: 'assets/audio/chef_ingredient.mp3',
  chef_burger: 'assets/audio/chef_burger.mp3',
  chef_pizza: 'assets/audio/chef_pizza.mp3',
  chef_hotdog: 'assets/audio/chef_hotdog.mp3',
  chef_dessert: 'assets/audio/chef_dessert.mp3',
  chef_fever: 'assets/audio/chef_fever.mp3',
  chef_oido: 'assets/audio/chef_oido.mp3',
  chef_fuego: 'assets/audio/chef_fuego.mp3',
  chef_servicio: 'assets/audio/chef_servicio.mp3',
  chef_marchando: 'assets/audio/chef_marchando.mp3',
  charlie_voy_caliente: 'assets/audio/charlie_voy_caliente.mp3',
  tali_dame_apurate: 'assets/audio/tali_dame_apurate.mp3',
  tali_sos_boludo: 'assets/audio/tali_sos_boludo.mp3',
  charlie_no_pago_hora: 'assets/audio/charlie_no_pago_hora.mp3',
  charlie_oido_marcha: 'assets/audio/charlie_oido_marcha.mp3',
  charlie_quema_plancha: 'assets/audio/charlie_quema_plancha.mp3',
  charlie_ese_no_va: 'assets/audio/charlie_ese_no_va.mp3',
  tali_mas_rapido: 'assets/audio/tali_mas_rapido.mp3',
  tali_ojo_sarten: 'assets/audio/tali_ojo_sarten.mp3',
  tali_va_volando: 'assets/audio/tali_va_volando.mp3',
  tali_falta_lechuga: 'assets/audio/tali_falta_lechuga.mp3',
  charlie_me_corte: 'assets/audio/charlie_me_corte.mp3',
  charlie_queme_todo: 'assets/audio/charlie_queme_todo.mp3',
  tali_oido_marcha: 'assets/audio/tali_oido_marcha.mp3',
  tali_fuego_cocina: 'assets/audio/tali_fuego_cocina.mp3',
  tali_saliendo_mesa_cuatro: 'assets/audio/tali_saliendo_mesa_cuatro.mp3',
  tali_limpia_plancha: 'assets/audio/tali_limpia_plancha.mp3',
  charlie_resbale_aceite: 'assets/audio/charlie_resbale_aceite.mp3',
  tali_cruzaste_pedidos: 'assets/audio/tali_cruzaste_pedidos.mp3',
  tali_donde_papas: 'assets/audio/tali_donde_papas.mp3',
  charlie_choca_cinco: 'assets/audio/charlie_choca_cinco.mp3',
  chef_milanesa: 'assets/audio/chef_milanesa.mp3',
  chef_empanadas: 'assets/audio/chef_empanadas.mp3',
  chef_papas: 'assets/audio/chef_papas.mp3',
  chef_choripan: 'assets/audio/chef_choripan.mp3',
  chef_lomito: 'assets/audio/chef_lomito.mp3',
  chef_fugazzeta: 'assets/audio/chef_fugazzeta.mp3',
  chef_churros: 'assets/audio/chef_churros.mp3',
  charlie_sal_azucar: 'assets/audio/charlie_sal_azucar.mp3',
  tali_corta_cebolla: 'assets/audio/tali_corta_cebolla.mp3',
  charlie_mate_plancha: 'assets/audio/charlie_mate_plancha.mp3',
  tali_mesa_ocho_espera: 'assets/audio/tali_mesa_ocho_espera.mp3',
  charlie_pimienta_achis: 'assets/audio/charlie_pimienta_achis.mp3',
  tali_somos_cracks: 'assets/audio/tali_somos_cracks.mp3',
  tali_puta_madre_charlie: 'assets/audio/tali_puta_madre_charlie.mp3',
  tali_la_concha_plato: 'assets/audio/tali_la_concha_plato.mp3',
  tali_carajo_quemaste: 'assets/audio/tali_carajo_quemaste.mp3',
  tali_que_mierda_hiciste: 'assets/audio/tali_que_mierda_hiciste.mp3',
  charlie_la_puta_madre: 'assets/audio/charlie_la_puta_madre.mp3',
  charlie_no_rompas_pelotas: 'assets/audio/charlie_no_rompas_pelotas.mp3',
  charlie_que_cagada: 'assets/audio/charlie_que_cagada.mp3',
  charlie_todo_al_carajo: 'assets/audio/charlie_todo_al_carajo.mp3',
  critico_llegada: 'assets/audio/critico_llegada.mp3',
  tali_panico_critico: 'assets/audio/tali_panico_critico.mp3',
  charlie_panico_critico: 'assets/audio/charlie_panico_critico.mp3',
  critico_victoria: 'assets/audio/critico_victoria.mp3',
  critico_furioso: 'assets/audio/critico_furioso.mp3',
  tali_delivery_nocturno: 'assets/audio/tali_delivery_nocturno.mp3',
  tali_boludo_bola: 'assets/audio/tali_boludo_bola.mp3',
  charlie_culpa_tali: 'assets/audio/charlie_culpa_tali.mp3',
  tali_manos_manteca: 'assets/audio/tali_manos_manteca.mp3',
  charlie_andate_cagar: 'assets/audio/charlie_andate_cagar.mp3',
  tali_ni_una_empanada: 'assets/audio/tali_ni_una_empanada.mp3',
  charlie_sarten_cabeza: 'assets/audio/charlie_sarten_cabeza.mp3',
  tali_che_genio: 'assets/audio/tali_che_genio.mp3',
  charlie_delivery_moto: 'assets/audio/charlie_delivery_moto.mp3',
  tali_chiste_carbon: 'assets/audio/tali_chiste_carbon.mp3',
  tali_chiste_teflon: 'assets/audio/tali_chiste_teflon.mp3',
  tali_chiste_microondas: 'assets/audio/tali_chiste_microondas.mp3',
  tali_chiste_huevo: 'assets/audio/tali_chiste_huevo.mp3',
  tali_chiste_ceniza: 'assets/audio/tali_chiste_ceniza.mp3',
  tali_chiste_colador: 'assets/audio/tali_chiste_colador.mp3',
  tali_olla_multiball: 'assets/audio/tali_olla_multiball.mp3',
  charlie_sarten_pop: 'assets/audio/charlie_sarten_pop.mp3',
  tali_insulto_salame: 'assets/audio/tali_insulto_salame.mp3',
  charlie_cagada_pedo_tali: 'assets/audio/charlie_cagada_pedo_tali.mp3',
  tali_insulto_papa_frita: 'assets/audio/tali_insulto_papa_frita.mp3',
  charlie_insulto_sargento: 'assets/audio/charlie_insulto_sargento.mp3',
  tali_sarten_locura: 'assets/audio/tali_sarten_locura.mp3',
  charlie_multiball_caos: 'assets/audio/charlie_multiball_caos.mp3',
  tali_insulto_churro: 'assets/audio/tali_insulto_churro.mp3',
  charlie_disparate_raton: 'assets/audio/charlie_disparate_raton.mp3',
  charlie_donde_aprendiste: 'assets/audio/charlie_donde_aprendiste.mp3',
  tali_fuiste_mi_profesor: 'assets/audio/tali_fuiste_mi_profesor.mp3',
  tali_todo_dulce_cupcake: 'assets/audio/tali_todo_dulce_cupcake.mp3',
  charlie_pasteleria_tele: 'assets/audio/charlie_pasteleria_tele.mp3',
  tali_facu_merengue: 'assets/audio/tali_facu_merengue.mp3',
  charlie_salia_en_tele: 'assets/audio/charlie_salia_en_tele.mp3',
  charlie_no_te_ensene: 'assets/audio/charlie_no_te_ensene.mp3',
  tali_profe_todo_dulce: 'assets/audio/tali_profe_todo_dulce.mp3',
  tali_dale_todo_dulce: 'assets/audio/tali_dale_todo_dulce.mp3',
  charlie_reprobada_facu: 'assets/audio/charlie_reprobada_facu.mp3',
  tali_todo_dulce_postre: 'assets/audio/tali_todo_dulce_postre.mp3',
  tali_maestro_siete_fuegos: 'assets/audio/tali_maestro_siete_fuegos.mp3',
  tali_lava_platos: 'assets/audio/tali_lava_platos.mp3',
  tali_carne_cruda: 'assets/audio/tali_carne_cruda.mp3',
  tali_mucho_aceite: 'assets/audio/tali_mucho_aceite.mp3',
  tali_tomo_cocina: 'assets/audio/tali_tomo_cocina.mp3',
  charlie_fuego_artistico: 'assets/audio/charlie_fuego_artistico.mp3',
  charlie_anecdota_burrito: 'assets/audio/charlie_anecdota_burrito.mp3',
  tali_anecdota_caballito: 'assets/audio/tali_anecdota_caballito.mp3',
  charlie_anecdota_mandonas: 'assets/audio/charlie_anecdota_mandonas.mp3',
  tali_anecdota_dona: 'assets/audio/tali_anecdota_dona.mp3',
  charlie_anecdota_dinamita: 'assets/audio/charlie_anecdota_dinamita.mp3',
  tali_anecdota_vietnamita: 'assets/audio/tali_anecdota_vietnamita.mp3',
  charlie_anecdota_embrion: 'assets/audio/charlie_anecdota_embrion.mp3',
  tali_anecdota_brioche: 'assets/audio/tali_anecdota_brioche.mp3',
  charlie_reina_servicio: 'assets/audio/charlie_reina_servicio.mp3',
  tali_no_tocas_sarten: 'assets/audio/tali_no_tocas_sarten.mp3',
  tali_charlando_barra: 'assets/audio/tali_charlando_barra.mp3',
  charlie_relaciones_publicas: 'assets/audio/charlie_relaciones_publicas.mp3',
  charlie_tele_jurado_diez: 'assets/audio/charlie_tele_jurado_diez.mp3',
  tali_tele_ensalada_caesar: 'assets/audio/tali_tele_ensalada_caesar.mp3',
  tali_tele_conductora_caviar: 'assets/audio/tali_tele_conductora_caviar.mp3',
  charlie_tele_caviar_genio: 'assets/audio/charlie_tele_caviar_genio.mp3',
  charlie_futuro_tecnicas: 'assets/audio/charlie_futuro_tecnicas.mp3',
  tali_futuro_milanesa: 'assets/audio/tali_futuro_milanesa.mp3',
  charlie_futuro_espuma: 'assets/audio/charlie_futuro_espuma.mp3',
  tali_futuro_volvete: 'assets/audio/tali_futuro_volvete.mp3',
  jueza_tele_inicio: 'assets/audio/jueza_tele_inicio.mp3',
  jueza_tele_cero: 'assets/audio/jueza_tele_cero.mp3',
  jueza_tele_once: 'assets/audio/jueza_tele_once.mp3',
  tali_express_inicio: 'assets/audio/tali_express_inicio.mp3',
  tali_express_victoria: 'assets/audio/tali_express_victoria.mp3',
  welcome_cocina_pop_x: 'assets/audio/welcome_cocina_pop_x.mp3',
};

export type ChefVoiceKey =
  | 'chef_ingredient'
  | 'chef_burger'
  | 'chef_pizza'
  | 'chef_hotdog'
  | 'chef_milanesa'
  | 'chef_empanadas'
  | 'chef_papas'
  | 'chef_choripan'
  | 'chef_lomito'
  | 'chef_fugazzeta'
  | 'chef_churros'
  | 'chef_dessert'
  | 'chef_fever'
  | 'chef_oido'
  | 'chef_fuego'
  | 'chef_servicio'
  | 'chef_marchando'
  | 'charlie_voy_caliente'
  | 'tali_dame_apurate'
  | 'tali_sos_boludo'
  | 'charlie_no_pago_hora'
  | 'charlie_oido_marcha'
  | 'charlie_quema_plancha'
  | 'charlie_ese_no_va'
  | 'tali_mas_rapido'
  | 'tali_ojo_sarten'
  | 'tali_va_volando'
  | 'tali_falta_lechuga'
  | 'charlie_me_corte'
  | 'charlie_queme_todo'
  | 'tali_oido_marcha'
  | 'tali_fuego_cocina'
  | 'tali_saliendo_mesa_cuatro'
  | 'tali_limpia_plancha'
  | 'charlie_resbale_aceite'
  | 'tali_cruzaste_pedidos'
  | 'tali_donde_papas'
  | 'charlie_choca_cinco'
  | 'charlie_sal_azucar'
  | 'tali_corta_cebolla'
  | 'charlie_mate_plancha'
  | 'tali_mesa_ocho_espera'
  | 'charlie_pimienta_achis'
  | 'tali_somos_cracks'
  | 'tali_puta_madre_charlie'
  | 'tali_la_concha_plato'
  | 'tali_carajo_quemaste'
  | 'tali_que_mierda_hiciste'
  | 'charlie_la_puta_madre'
  | 'charlie_no_rompas_pelotas'
  | 'charlie_que_cagada'
  | 'charlie_todo_al_carajo'
  | 'critico_llegada'
  | 'tali_panico_critico'
  | 'charlie_panico_critico'
  | 'critico_victoria'
  | 'critico_furioso'
  | 'tali_delivery_nocturno'
  | 'tali_boludo_bola'
  | 'charlie_culpa_tali'
  | 'tali_manos_manteca'
  | 'charlie_andate_cagar'
  | 'tali_ni_una_empanada'
  | 'charlie_sarten_cabeza'
  | 'tali_che_genio'
  | 'charlie_delivery_moto'
  | 'tali_chiste_carbon'
  | 'tali_chiste_teflon'
  | 'tali_chiste_microondas'
  | 'tali_chiste_huevo'
  | 'tali_chiste_ceniza'
  | 'tali_chiste_colador'
  | 'tali_olla_multiball'
  | 'charlie_sarten_pop'
  | 'tali_insulto_salame'
  | 'charlie_cagada_pedo_tali'
  | 'tali_insulto_papa_frita'
  | 'charlie_insulto_sargento'
  | 'tali_sarten_locura'
  | 'charlie_multiball_caos'
  | 'tali_insulto_churro'
  | 'charlie_disparate_raton'
  | 'charlie_donde_aprendiste'
  | 'tali_fuiste_mi_profesor'
  | 'tali_todo_dulce_cupcake'
  | 'charlie_pasteleria_tele'
  | 'tali_facu_merengue'
  | 'charlie_salia_en_tele'
  | 'charlie_no_te_ensene'
  | 'tali_profe_todo_dulce'
  | 'tali_dale_todo_dulce'
  | 'charlie_reprobada_facu'
  | 'tali_todo_dulce_postre'
  | 'tali_maestro_siete_fuegos'
  | 'tali_lava_platos'
  | 'tali_carne_cruda'
  | 'tali_mucho_aceite'
  | 'tali_tomo_cocina'
  | 'charlie_fuego_artistico'
  | 'charlie_anecdota_burrito'
  | 'tali_anecdota_caballito'
  | 'charlie_anecdota_mandonas'
  | 'tali_anecdota_dona'
  | 'charlie_anecdota_dinamita'
  | 'tali_anecdota_vietnamita'
  | 'charlie_anecdota_embrion'
  | 'tali_anecdota_brioche'
  | 'charlie_reina_servicio'
  | 'tali_no_tocas_sarten'
  | 'tali_charlando_barra'
  | 'charlie_relaciones_publicas'
  | 'charlie_tele_jurado_diez'
  | 'tali_tele_ensalada_caesar'
  | 'tali_tele_conductora_caviar'
  | 'charlie_tele_caviar_genio'
  | 'charlie_futuro_tecnicas'
  | 'tali_futuro_milanesa'
  | 'charlie_futuro_espuma'
  | 'tali_futuro_volvete'
  | 'jueza_tele_inicio'
  | 'jueza_tele_cero'
  | 'jueza_tele_once'
  | 'tali_express_inicio'
  | 'tali_express_victoria'
  | 'welcome_cocina_pop_x';

const VOICE_DURATION_MS: Record<ChefVoiceKey, number> = {
  chef_ingredient: 1400,
  chef_burger: 1800,
  chef_pizza: 1800,
  chef_hotdog: 1800,
  chef_milanesa: 4200,
  chef_empanadas: 3100,
  chef_papas: 3350,
  chef_choripan: 5760,
  chef_lomito: 5470,
  chef_fugazzeta: 5730,
  chef_churros: 6220,
  chef_dessert: 1800,
  chef_fever: 1800,
  chef_oido: 1400,
  chef_fuego: 1400,
  chef_servicio: 1600,
  chef_marchando: 1500,
  charlie_voy_caliente: 1700,
  tali_dame_apurate: 1700,
  tali_sos_boludo: 2700,
  charlie_no_pago_hora: 2500,
  charlie_oido_marcha: 1800,
  charlie_quema_plancha: 1550,
  charlie_ese_no_va: 2150,
  tali_mas_rapido: 2350,
  tali_ojo_sarten: 1450,
  tali_va_volando: 2600,
  tali_falta_lechuga: 2600,
  charlie_me_corte: 3850,
  charlie_queme_todo: 2650,
  tali_oido_marcha: 1380,
  tali_fuego_cocina: 1820,
  tali_saliendo_mesa_cuatro: 1520,
  tali_limpia_plancha: 1980,
  charlie_resbale_aceite: 2980,
  tali_cruzaste_pedidos: 4920,
  tali_donde_papas: 3580,
  charlie_choca_cinco: 3440,
  charlie_sal_azucar: 4380,
  tali_corta_cebolla: 4210,
  charlie_mate_plancha: 2700,
  tali_mesa_ocho_espera: 2790,
  charlie_pimienta_achis: 5280,
  tali_somos_cracks: 4290,
  tali_puta_madre_charlie: 3690,
  tali_la_concha_plato: 3690,
  tali_carajo_quemaste: 4430,
  tali_que_mierda_hiciste: 4200,
  charlie_la_puta_madre: 4200,
  charlie_no_rompas_pelotas: 3460,
  charlie_que_cagada: 5530,
  charlie_todo_al_carajo: 4850,
  critico_llegada: 7800,
  tali_panico_critico: 5130,
  charlie_panico_critico: 4350,
  critico_victoria: 6850,
  critico_furioso: 6220,
  tali_delivery_nocturno: 4780,
  tali_boludo_bola: 4810,
  charlie_culpa_tali: 4990,
  tali_manos_manteca: 5370,
  charlie_andate_cagar: 5080,
  tali_ni_una_empanada: 6410,
  charlie_sarten_cabeza: 5160,
  tali_che_genio: 5680,
  charlie_delivery_moto: 4300,
  tali_chiste_carbon: 6610,
  tali_chiste_teflon: 6950,
  tali_chiste_microondas: 9560,
  tali_chiste_huevo: 3960,
  tali_chiste_ceniza: 4380,
  tali_chiste_colador: 7550,
  tali_olla_multiball: 4580,
  charlie_sarten_pop: 4620,
  tali_insulto_salame: 5910,
  charlie_cagada_pedo_tali: 5720,
  tali_insulto_papa_frita: 8830,
  charlie_insulto_sargento: 6810,
  tali_sarten_locura: 5080,
  charlie_multiball_caos: 3900,
  tali_insulto_churro: 5800,
  charlie_disparate_raton: 5240,
  charlie_donde_aprendiste: 2240,
  tali_fuiste_mi_profesor: 2850,
  tali_todo_dulce_cupcake: 5190,
  charlie_pasteleria_tele: 2860,
  tali_facu_merengue: 5880,
  charlie_salia_en_tele: 4050,
  charlie_no_te_ensene: 2230,
  tali_profe_todo_dulce: 5340,
  tali_dale_todo_dulce: 3510,
  charlie_reprobada_facu: 2620,
  tali_todo_dulce_postre: 4620,
  tali_maestro_siete_fuegos: 4480,
  tali_lava_platos: 2930,
  tali_carne_cruda: 4810,
  tali_mucho_aceite: 4150,
  tali_tomo_cocina: 4000,
  charlie_fuego_artistico: 6520,
  charlie_anecdota_burrito: 4970,
  tali_anecdota_caballito: 6780,
  charlie_anecdota_mandonas: 6440,
  tali_anecdota_dona: 5480,
  charlie_anecdota_dinamita: 5760,
  tali_anecdota_vietnamita: 4980,
  charlie_anecdota_embrion: 4550,
  tali_anecdota_brioche: 5140,
  charlie_reina_servicio: 6140,
  tali_no_tocas_sarten: 5590,
  tali_charlando_barra: 5020,
  charlie_relaciones_publicas: 6370,
  charlie_tele_jurado_diez: 7600,
  tali_tele_ensalada_caesar: 10010,
  tali_tele_conductora_caviar: 8620,
  charlie_tele_caviar_genio: 6940,
  charlie_futuro_tecnicas: 7200,
  tali_futuro_milanesa: 5750,
  charlie_futuro_espuma: 8490,
  tali_futuro_volvete: 7390,
  jueza_tele_inicio: 5480,
  jueza_tele_cero: 4980,
  jueza_tele_once: 5800,
  tali_express_inicio: 4130,
  tali_express_victoria: 4090,
  welcome_cocina_pop_x: 11010,
};

type CookingBumperKey = 'sizzle' | 'cook_pan_clang' | 'cook_knife_chop' | 'cook_fryer_pop' | 'cook_bell_ding';
type CookingRampKey = 'ramp_steam_whoosh' | 'ramp_rail_clatter' | 'ramp_pan_slide';

const BUMPER_COOK_POOL: readonly CookingBumperKey[] = [
  'sizzle',
  'cook_pan_clang',
  'cook_knife_chop',
  'cook_fryer_pop',
  'cook_bell_ding',
];

const RAMP_COOK_POOL: readonly CookingRampKey[] = [
  'ramp_steam_whoosh',
  'ramp_rail_clatter',
  'ramp_pan_slide',
];

interface MusicModeTrackConfig {
  key: keyof typeof SFX_TRACKS;
  trackGain: number;
  busVol: number;
  duckVol: number;
}

const MUSIC_MODE_CONFIG: Record<MusicMode, MusicModeTrackConfig> = {
  normal: { key: 'bgm', trackGain: 0.95, busVol: 0.34, duckVol: 0.10 },
  service: { key: 'bgm_service', trackGain: 0.84, busVol: 0.42, duckVol: 0.13 },
  tv_menu: { key: 'bgm_tv_menu', trackGain: 1.0, busVol: 0.38, duckVol: 0.11 },
  future: { key: 'bgm_future', trackGain: 0.78, busVol: 0.38, duckVol: 0.11 },
  night: { key: 'bgm_night', trackGain: 0.92, busVol: 0.37, duckVol: 0.11 },
  urgent: { key: 'bgm_urgent', trackGain: 0.60, busVol: 0.41, duckVol: 0.12 },
};

export class PinballAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private currentMusicMode: MusicMode = 'normal';
  private feverEnergy = false;
  private voiceBusyUntil = 0;
  private voiceDuckUntil = 0;
  private voiceDuckRestoreTimer: number | null = null;
  private banterCooldownUntil = 0;
  private serviceActive = false;
  private lastBumperCookIdx = -1;
  private lastRampCookIdx = -1;
  private recentSfxTimes: number[] = [];

  constructor() {
    this.mgr = createAudio({
      bgmVolume: MUSIC_MODE_CONFIG.normal.busVol,
      sfxVolume: 0.86,
      muteStorageKey: 'cocina_pop_x_muted',
      defaultSfxMinGapMs: 42,
    });
  }

  private getBaseBgmVolume(): number {
    const cfg = MUSIC_MODE_CONFIG[this.currentMusicMode];
    const feverBoost = this.feverEnergy && this.currentMusicMode === 'normal' ? 0.05 : 0;
    const serviceBoost = this.serviceActive && this.currentMusicMode === 'normal' ? 0.08 : 0;
    return Math.min(0.48, cfg.busVol + feverBoost + serviceBoost);
  }

  private getDuckBgmVolume(): number {
    const cfg = MUSIC_MODE_CONFIG[this.currentMusicMode];
    return this.serviceActive ? Math.max(cfg.duckVol, 0.12) : cfg.duckVol;
  }

  private isVoiceDucking(): boolean {
    return performance.now() < this.voiceDuckUntil;
  }

  private getSfxDuckFactor(): number {
    return this.isVoiceDucking() ? 0.36 : 1.0;
  }

  private applyVoiceDucking(durationMs: number): void {
    const now = performance.now();
    const targetUntil = now + durationMs + 180;
    if (targetUntil > this.voiceDuckUntil) {
      this.voiceDuckUntil = targetUntil;
    }

    const duckBgmVol = this.getDuckBgmVolume();
    const ctx = this.mgr.context;
    const bgmGain = this.mgr.bgmGain;
    if (ctx && bgmGain) {
      bgmGain.gain.cancelScheduledValues(ctx.currentTime);
      bgmGain.gain.setTargetAtTime(duckBgmVol, ctx.currentTime, 0.045);
    } else {
      this.mgr.setBgmVolume(duckBgmVol);
    }

    if (this.voiceDuckRestoreTimer !== null) {
      window.clearTimeout(this.voiceDuckRestoreTimer);
    }
    const waitMs = Math.max(80, this.voiceDuckUntil - performance.now() + 25);
    this.voiceDuckRestoreTimer = window.setTimeout(() => {
      this.voiceDuckRestoreTimer = null;
      if (performance.now() < this.voiceDuckUntil - 20) {
        this.applyVoiceDucking(this.voiceDuckUntil - performance.now());
        return;
      }
      this.restoreBgmVolume();
    }, waitMs);
  }

  private restoreBgmVolume(): void {
    const baseVol = this.getBaseBgmVolume();
    const ctx = this.mgr.context;
    const bgmGain = this.mgr.bgmGain;
    if (ctx && bgmGain) {
      bgmGain.gain.cancelScheduledValues(ctx.currentTime);
      bgmGain.gain.setTargetAtTime(baseVol, ctx.currentTime, 0.14);
    }
    this.mgr.setBgmVolume(baseVol);
  }

  /**
   * Prevents loud SFX pile-ups during multiball & chaotic events while
   * automatically scaling down non-voice SFX whenever a character is speaking.
   */
  private reserveSfxGain(baseVolume: number, important = false): number {
    const now = performance.now();
    while (this.recentSfxTimes.length > 0 && now - this.recentSfxTimes[0] > 220) {
      this.recentSfxTimes.shift();
    }
    const ducking = this.isVoiceDucking();
    const maxConcurrent = ducking ? 2 : 4;
    if (!important && this.recentSfxTimes.length >= maxConcurrent) {
      return 0;
    }
    this.recentSfxTimes.push(now);
    const crowdScale = this.recentSfxTimes.length >= 3 ? 0.72 : this.recentSfxTimes.length === 2 ? 0.86 : 1.0;
    return Math.max(0.05, Math.min(1.0, baseVolume * crowdScale * (ducking ? 0.36 : 1.0)));
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    await this.mgr.load(SFX_TRACKS);
    this.loaded = true;
  }

  private startCurrentModeTrack(fadeMs = 600): void {
    const cfg = MUSIC_MODE_CONFIG[this.currentMusicMode];
    this.mgr.playBgm(cfg.key, { loop: true, volume: cfg.trackGain, fadeMs });
    if (!this.isVoiceDucking()) {
      this.restoreBgmVolume();
    }
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted && this.loaded) {
      this.bgmStarted = true;
      this.startCurrentModeTrack(600);
    }
  }

  ensureBgm(): void {
    if (!this.bgmStarted && this.loaded) {
      this.bgmStarted = true;
      this.startCurrentModeTrack(600);
    }
  }

  /**
   * Smoothly crossfades to the musical theme matching the active challenge/mode
   * while preserving automatic voice ducking whenever Charlie, Tali, or the judge speaks.
   */
  setMusicMode(mode: MusicMode, fadeMs = 650): void {
    if (this.currentMusicMode === mode) return;
    this.currentMusicMode = mode;
    if (this.bgmStarted && this.loaded) {
      this.startCurrentModeTrack(fadeMs);
    } else if (!this.isVoiceDucking()) {
      this.restoreBgmVolume();
    }
  }

  getMusicMode(): MusicMode {
    return this.currentMusicMode;
  }

  setFeverEnergy(active: boolean): void {
    if (this.feverEnergy === active) return;
    this.feverEnergy = active;
    if (!this.isVoiceDucking()) {
      this.restoreBgmVolume();
    }
  }

  setServiceMode(active: boolean): void {
    if (this.serviceActive === active) return;
    this.serviceActive = active;
    if (!this.isVoiceDucking()) {
      this.restoreBgmVolume();
    }
  }

  playSfx(
    key: keyof typeof SFX_TRACKS,
    opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number }
  ): void {
    if (!this.loaded) return;
    const important =
      key === 'drain' ||
      key === 'extra_ball' ||
      key === 'recipe_complete' ||
      key === 'coin_insert' ||
      key === 'power_up';
    const vol = this.reserveSfxGain(opts?.volume ?? 0.76, important);
    if (vol <= 0) return;
    this.mgr.playSfx(key, { ...opts, volume: vol });
  }

  /**
   * Layers the punchy pinball bumper solenoid with varied kitchen cooking SFX
   * (sizzling grill, pan clang, knife chop, fryer pop, bell ding) so every hit feels distinct.
   */
  playBumperKitchenSfx(propKind?: 'skillet' | 'pizza' | 'burger'): void {
    if (!this.loaded) return;
    const hitVol = this.reserveSfxGain(0.76, false);
    if (hitVol <= 0) return;
    this.mgr.playSfx('bumper_hit', { volume: hitVol, jitter: 0.09, minGapMs: 55 });

    if (this.isVoiceDucking()) return;

    let idx = Math.floor(Math.random() * BUMPER_COOK_POOL.length);
    if (idx === this.lastBumperCookIdx) {
      idx = (idx + 1 + Math.floor(Math.random() * (BUMPER_COOK_POOL.length - 1))) % BUMPER_COOK_POOL.length;
    }
    if (propKind === 'skillet' && Math.random() < 0.38) {
      idx = Math.random() < 0.55 ? 1 : 0;
    } else if (propKind === 'pizza' && Math.random() < 0.32) {
      idx = Math.random() < 0.5 ? 2 : 4;
    } else if (propKind === 'burger' && Math.random() < 0.32) {
      idx = Math.random() < 0.55 ? 3 : 0;
    }
    this.lastBumperCookIdx = idx;

    const cookKey = BUMPER_COOK_POOL[idx];
    const volumeMap: Record<CookingBumperKey, number> = {
      sizzle: 0.42,
      cook_pan_clang: 0.52,
      cook_knife_chop: 0.56,
      cook_fryer_pop: 0.50,
      cook_bell_ding: 0.44,
    };
    const cookVol = this.reserveSfxGain(volumeMap[cookKey], false);
    if (cookVol <= 0) return;
    this.mgr.playSfx(cookKey, {
      volume: cookVol,
      jitter: 0.11,
      minGapMs: 90,
    });
  }

  /**
   * Layers the classic wireform ramp roll with steam whoosh, metallic rail clatter,
   * or sizzling pan slide so ramp shots sound lively and kinetic.
   */
  playRampKitchenSfx(rampId: 'left_ramp' | 'right_ramp'): void {
    if (!this.loaded) return;
    const rollVol = this.reserveSfxGain(0.82, true);
    if (rollVol > 0) {
      this.mgr.playSfx('ramp_roll', { volume: rollVol, rate: rampId === 'left_ramp' ? 1.04 : 0.97, jitter: 0.04 });
    }
    if (this.isVoiceDucking()) return;

    let idx = Math.floor(Math.random() * RAMP_COOK_POOL.length);
    if (idx === this.lastRampCookIdx) {
      idx = (idx + 1) % RAMP_COOK_POOL.length;
    }
    this.lastRampCookIdx = idx;
    const layerKey = RAMP_COOK_POOL[idx];
    const volumeMap: Record<CookingRampKey, number> = {
      ramp_steam_whoosh: 0.58,
      ramp_rail_clatter: 0.60,
      ramp_pan_slide: 0.56,
    };
    const layerVol = this.reserveSfxGain(volumeMap[layerKey], false);
    if (layerVol <= 0) return;
    this.mgr.playSfx(layerKey, {
      volume: layerVol,
      jitter: 0.06,
      minGapMs: 120,
    });
  }

  /** Synthesized arcade suction-whoosh + chime on the shared WebAudio SFX bus */
  playScoopWarp(isEject = false): void {
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isEject ? 'triangle' : 'sine';
    if (isEject) {
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.16);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.28, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    } else {
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.22);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.42);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.24, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    }
    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + (isEject ? 0.26 : 0.46));
  }

  /** Mechanical whir + latch clack when the 3D backbox panel rotates 180° */
  playPanelFlip(): void {
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.linearRampToValueAtTime(240, now + 0.35);
    osc.frequency.linearRampToValueAtTime(140, now + 0.65);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.72);
  }

  /** Bright kitchen service bell ding for Charlie & Tali order rush */
  playServiceBell(): void {
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    for (const freq of [1568, 3136]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(freq === 1568 ? 0.22 : 0.09, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.58);
    }
  }

  /** Crisp mechanical reel tick while the DMD bonus slot-machine spins */
  playSlotTick(pitchIndex = 0): void {
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 540 + (pitchIndex % 6) * 58;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.58, now + 0.042);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.052);
  }

  /** Punchy ascending arcade lock-in chime as each of the 3 slot reels locks */
  playSlotLock(reelIndex: number): void {
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const notes = [587.33, 783.99, 1046.5]; // D5 -> G5 -> C6
    const freq = notes[Math.min(reelIndex, notes.length - 1)];

    // Crisp mechanical latch + bright arcade dual-tone chime
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 3200;

    osc1.type = 'square';
    osc1.frequency.setValueAtTime(freq, now);
    osc1.frequency.setValueAtTime(freq * 1.25, now + 0.055);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);
    osc2.frequency.setValueAtTime(freq * 2.5, now + 0.055);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(reelIndex === 2 ? 0.24 : 0.18, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (reelIndex === 2 ? 0.34 : 0.24));

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.36);
    osc2.stop(now + 0.36);
  }

  /** Unmistakable arcade jackpot/bonus won fanfare arpeggio with brassy punch & high bell shimmer */
  playSlotWin(): void {
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || this.mgr.isMuted()) return;
    const now = ctx.currentTime;

    // Celebratory rising C-major 9 arcade fanfare + final triumphant chord hit
    const notes = [
      { f: 523.25, t: 0.0, dur: 0.24, vol: 0.18 },
      { f: 659.25, t: 0.055, dur: 0.24, vol: 0.18 },
      { f: 783.99, t: 0.11, dur: 0.26, vol: 0.20 },
      { f: 1046.5, t: 0.165, dur: 0.34, vol: 0.22 },
      { f: 1318.5, t: 0.225, dur: 0.42, vol: 0.22 },
      { f: 1567.98, t: 0.29, dur: 0.52, vol: 0.20 },
      // Warm celebratory chord shimmer at the peak
      { f: 1046.5, t: 0.36, dur: 0.58, vol: 0.16 },
      { f: 1318.5, t: 0.36, dur: 0.58, vol: 0.14 },
      { f: 2093.0, t: 0.38, dur: 0.55, vol: 0.11 },
    ];

    for (const n of notes) {
      const start = now + n.t;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = n.f >= 1500 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(n.f, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(n.vol, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, start + n.dur);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + n.dur + 0.02);
    }

    // Punchy low-end arcade jackpot thump
    const bass = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bass.type = 'sawtooth';
    bass.frequency.setValueAtTime(261.63, now + 0.16);
    bass.frequency.exponentialRampToValueAtTime(130.81, now + 0.46);
    bassGain.gain.setValueAtTime(0.001, now + 0.16);
    bassGain.gain.linearRampToValueAtTime(0.16, now + 0.18);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 680;
    bass.connect(lpf);
    lpf.connect(bassGain);
    bassGain.connect(bus);
    bass.start(now + 0.16);
    bass.stop(now + 0.54);
  }

  /** Dramatic two-tone kitchen boss alarm when El Crítico de la Guía arrives */
  playCriticAlarm(): void {
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const hits = [
      { f: 440, t: 0.0, d: 0.16 },
      { f: 311.13, t: 0.17, d: 0.18 },
      { f: 440, t: 0.36, d: 0.16 },
      { f: 293.66, t: 0.53, d: 0.34 },
    ];
    for (const h of hits) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(h.f, now + h.t);
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.value = 1450;
      gain.gain.setValueAtTime(0.001, now + h.t);
      gain.gain.linearRampToValueAtTime(0.18, now + h.t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + h.t + h.d);
      osc.connect(lpf);
      lpf.connect(gain);
      gain.connect(bus);
      osc.start(now + h.t);
      osc.stop(now + h.t + h.d + 0.02);
    }
  }

  /** Crisp sparkling arpeggio for hitting the initial Skill Shot */
  playSkillShotFanfare(): void {
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const freqs = [659.25, 880, 1174.66, 1318.5, 1760];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  /** Power-down breaker thump + neon hum for Delivery Nocturno 3X */
  playNightPowerCut(): void {
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.42);
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = 520;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    osc.connect(lpf);
    lpf.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  /** Pressure cooker steam whistle + release pop for Ball Lock & Multiball explosion */
  playPressureHiss(explosive = false): void {
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const dur = explosive ? 0.65 : 0.34;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(explosive ? 420 : 680, now);
    osc.frequency.exponentialRampToValueAtTime(explosive ? 1560 : 1080, now + dur * 0.72);
    if (explosive) {
      osc.frequency.exponentialRampToValueAtTime(220, now + dur);
    }
    const bpf = ctx.createBiquadFilter();
    bpf.type = 'bandpass';
    bpf.frequency.value = explosive ? 1400 : 1850;
    bpf.Q.value = 3.2;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(explosive ? 0.24 : 0.16, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(bpf);
    bpf.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  /** Metallic hydraulic rise / sizzling chef-toss chime for Sartén Pop */
  playSkilletToss(isEject = false): void {
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isEject ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isEject ? 280 : 190, now);
    osc.frequency.exponentialRampToValueAtTime(isEject ? 920 : 520, now + (isEject ? 0.22 : 0.34));
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(isEject ? 0.25 : 0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (isEject ? 0.26 : 0.38));
    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.40);
  }

  /** Epic neon forcefield rise chord when Valla Protectora pops up during Multiball */
  playBarrierActivate(): void {
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const freqs = [261.63, 392.0, 523.25, 783.99];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
      const t0 = now + idx * 0.045;
      osc.frequency.setValueAtTime(f * 0.72, t0);
      osc.frequency.exponentialRampToValueAtTime(f * 1.12, t0 + 0.22);
      const lpf = ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(2200, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.11, t0 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.36);
      osc.connect(lpf);
      lpf.connect(gain);
      gain.connect(bus);
      osc.start(t0);
      osc.stop(t0 + 0.38);
    });
  }

  /** Punchy neon shield ricochet when a ball bounces off the Valla Protectora */
  playBarrierBounce(): void {
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.20);
  }

  /** Dramatic TV cooking-show brassy broadcast sting */
  playTvShowSting(): void {
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const duck = this.getSfxDuckFactor();
    const notes = [
      { f: 392.0, t: 0.0, d: 0.14 },
      { f: 493.88, t: 0.10, d: 0.14 },
      { f: 587.33, t: 0.20, d: 0.18 },
      { f: 783.99, t: 0.30, d: 0.36 },
    ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, now + n.t);
      gain.gain.setValueAtTime(0.001, now + n.t);
      gain.gain.linearRampToValueAtTime(0.18 * duck, now + n.t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.d + 0.02);
    }
  }

  /** Frantic double kitchen-bell + rapid closing-time pulse for Pedidos Express */
  playExpressAlarm(): void {
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const duck = this.getSfxDuckFactor();
    for (let i = 0; i < 3; i++) {
      const t0 = now + i * 0.13;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i === 2 ? 1760 : 1480, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.18 * duck, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.16);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t0);
      osc.stop(t0 + 0.18);
    }
  }

  /** Sci-fi neon synth power-up sweep for Charlie del Futuro */
  playFutureHoloActivate(): void {
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const duck = this.getSfxDuckFactor();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(1240, now + 0.34);
    const lpf = ctx.createBiquadFilter();
    lpf.type = 'bandpass';
    lpf.frequency.setValueAtTime(900, now);
    lpf.frequency.exponentialRampToValueAtTime(2400, now + 0.34);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16 * duck, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(lpf);
    lpf.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  /** Crisp holographic laser-portal chime ascending with hit count */
  playFutureHoloHit(hits = 1): void {
    const ctx = this.mgr.context;
    const bus = this.mgr.sfxGain;
    if (!ctx || !bus || this.mgr.isMuted()) return;
    const now = ctx.currentTime;
    const duck = this.getSfxDuckFactor();
    const base = 520 + Math.min(8, hits) * 95;
    for (const mult of [1, 1.5]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = mult === 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(base * mult, now);
      osc.frequency.exponentialRampToValueAtTime(base * mult * 1.45, now + 0.16);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime((mult === 1 ? 0.18 : 0.10) * duck, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.24);
    }
  }

  /**
   * Plays a Charlie/Tali/Judge/Chef voice line with overlap protection and
   * automatic BGM + SFX ducking so voices stay crystal clear during intense action.
   * Returns true if the voice actually started playing.
   */
  playChefVoice(key: ChefVoiceKey, priority = false): boolean {
    if (!this.loaded) return false;
    const now = performance.now();
    if (!priority && now < this.voiceBusyUntil) return false;
    if (priority && now < this.voiceBusyUntil - 1100) return false;
    const durMs = VOICE_DURATION_MS[key] ?? 1800;
    const rate = this.serviceActive ? 1.07 : 1.0;
    const effectiveDurMs = durMs / rate;
    this.voiceBusyUntil = now + effectiveDurMs + 380;
    this.applyVoiceDucking(effectiveDurMs);
    this.mgr.playSfx(key, { volume: 1.0, rate, jitter: 0, minGapMs: 220 });
    return true;
  }

  /**
   * Unlocks WebAudio on user gesture and plays the provocative Cocina Pop X welcome voiceover
   * before inserting the coin, without prematurely starting gameplay BGM.
   */
  playWelcomeIntro(): boolean {
    this.mgr.unlock();
    if (!this.loaded || this.mgr.isMuted()) return false;
    return this.playChefVoice('welcome_cocina_pop_x', true);
  }

  /**
   * Checks whether a banter voice can fire right now so callers never advance
   * or consume banter queues on cooldown-blocked hits.
   */
  canPlayBanterVoice(): boolean {
    if (!this.loaded) return false;
    const now = performance.now();
    return now >= this.voiceBusyUntil && now >= this.banterCooldownUntil;
  }

  /**
   * Throttled banter voice player for bumpers/ramps/off-order hits so voices
   * never spam or overlap during rapid bumper chains.
   */
  playBanterVoice(key: ChefVoiceKey, cooldownMs = 3400): boolean {
    if (!this.canPlayBanterVoice()) return false;
    const now = performance.now();
    const played = this.playChefVoice(key, false);
    if (played) {
      this.banterCooldownUntil = now + cooldownMs;
    }
    return played;
  }

  getVoiceDurationSec(key: ChefVoiceKey): number {
    const durMs = VOICE_DURATION_MS[key] ?? 1800;
    const rate = this.serviceActive ? 1.07 : 1.0;
    return durMs / rate / 1000;
  }

  extendBanterCooldown(msFromNow: number): void {
    const target = performance.now() + msFromNow;
    if (target > this.banterCooldownUntil) {
      this.banterCooldownUntil = target;
    }
  }

  resetVoiceCooldowns(): void {
    this.voiceBusyUntil = 0;
    this.voiceDuckUntil = 0;
    this.banterCooldownUntil = 0;
    this.recentSfxTimes.length = 0;
    if (this.voiceDuckRestoreTimer !== null) {
      window.clearTimeout(this.voiceDuckRestoreTimer);
      this.voiceDuckRestoreTimer = null;
    }
    this.restoreBgmVolume();
  }

  toggleMute(): boolean {
    this.mgr.unlock();
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  dispose(): void {
    if (this.voiceDuckRestoreTimer !== null) {
      window.clearTimeout(this.voiceDuckRestoreTimer);
      this.voiceDuckRestoreTimer = null;
    }
    this.mgr.dispose();
  }
}
