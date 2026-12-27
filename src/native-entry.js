// Puente a los plugins nativos de Capacitor.
import { LocalNotifications } from '@capacitor/local-notifications';
import { Preferences } from '@capacitor/preferences';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Capacitor, SystemBars, SystemBarsStyle, registerPlugin } from '@capacitor/core';
// Plugin propio (MainActivity): avisa al widget de la pantalla del celular que hay datos nuevos.
const NutriWidget = registerPlugin('NutriWidget');
import { SpeechRecognition } from '@capacitor-community/speech-recognition';
window.Native = { LocalNotifications, Preferences, App, Haptics, ImpactStyle, SystemBars, SystemBarsStyle, SpeechRecognition, NutriWidget, isNative: Capacitor.isNativePlatform() };
