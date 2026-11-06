/**
 * SparkDuo FontAwesome Icon System
 * 
 * Centralized icon library mapping all UI icons to FontAwesome Free icons
 * using @fortawesome/react-fontawesome. Provides drop-in compatibility
 * with size, color, fill, style, className, and DOM/event props.
 */
import React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';

import {
  faChartLine,
  faCircleExclamation,
  faArrowLeft,
  faArrowRight,
  faArrowsUpDown,
  faChartSimple,
  faBookOpen,
  faBriefcase,
  faCalendarDays,
  faCamera,
  faCheck,
  faCheckDouble,
  faCircleCheck,
  faChevronDown,
  faChevronRight,
  faChevronUp,
  faClock,
  faMugSaucer,
  faCompass,
  faDownload,
  faPenToSquare,
  faArrowUpRightFromSquare,
  faEye,
  faEyeSlash,
  faFire,
  faHeart,
  faCircleQuestion,
  faCircleInfo,
  faLayerGroup,
  faLock,
  faKey,
  faRightToBracket,
  faRightFromBracket,
  faEnvelope,
  faLocationDot,
  faBars,
  faComment,
  faCommentDots,
  faMicrophone,
  faMicrophoneSlash,
  faMoon,
  faMusic,
  faPause,
  faPhone,
  faPhoneSlash,
  faPlay,
  faPlus,
  faArrowsRotate,
  faRotateLeft,
  faScaleBalanced,
  faPaperPlane,
  faGear,
  faShield,
  faShieldHalved,
  faSliders,
  faMobileScreen,
  faFaceSmile,
  faWandMagicSparkles,
  faSquare,
  faStar,
  faSun,
  faToggleOff,
  faToggleOn,
  faTrashCan,
  faTrophy,
  faUser,
  faUsers,
  faVideo,
  faVideoSlash,
  faVolumeHigh,
  faWineGlass,
  faXmark,
  faCircleXmark,
} from '@fortawesome/free-solid-svg-icons';

import {
  faHeart as farHeart,
  faStar as farStar,
  faCircleQuestion as farCircleQuestion,
  faUser as farUser,
  faClock as farClock,
  faCalendar as farCalendar,
  faComment as farComment,
  faCommentDots as farCommentDots,
  faEnvelope as farEnvelope,
  faEye as farEye,
  faEyeSlash as farEyeSlash,
  faFaceSmile as farFaceSmile,
  faMoon as farMoon,
  faSun as farSun,
  faSquare as farSquare,
  faCompass as farCompass,
} from '@fortawesome/free-regular-svg-icons';

/**
 * Higher-order component wrapping FontAwesomeIcon with standard sizing,
 * fill/color handling, and accessibility.
 */
function createFAIcon(solidIcon, regularIcon) {
  const IconComponent = React.forwardRef(function Icon(
    {
      size = 18,
      color,
      fill,
      stroke,
      strokeWidth,
      className = '',
      style = {},
      ...rest
    },
    ref
  ) {
    const isOutlined = fill === 'none';
    const chosenIcon = isOutlined && regularIcon ? regularIcon : solidIcon;
    const computedColor = color || (fill && fill !== 'none' ? fill : undefined);

    const sizePx = typeof size === 'number' ? `${size}px` : size;
    const combinedStyle = {
      display: 'inline-block',
      verticalAlign: 'middle',
      width: sizePx,
      height: sizePx,
      fontSize: sizePx,
      lineHeight: 1,
      ...(computedColor ? { color: computedColor } : {}),
      ...style,
    };

    return (
      <FontAwesomeIcon
        ref={ref}
        icon={chosenIcon}
        className={className}
        style={combinedStyle}
        {...rest}
      />
    );
  });

  IconComponent.displayName = solidIcon?.iconName
    ? `FA_${solidIcon.iconName}`
    : 'FAIcon';

  return IconComponent;
}

// Export named icon components matching standard usage
export const Activity = createFAIcon(faChartLine);
export const AlertCircle = createFAIcon(faCircleExclamation);
export const ArrowLeft = createFAIcon(faArrowLeft);
export const ArrowRight = createFAIcon(faArrowRight);
export const ArrowUpDown = createFAIcon(faArrowsUpDown);
export const BarChart3 = createFAIcon(faChartSimple);
export const BookOpen = createFAIcon(faBookOpen);
export const Briefcase = createFAIcon(faBriefcase);
export const Calendar = createFAIcon(faCalendarDays, farCalendar);
export const Camera = createFAIcon(faCamera);
export const Check = createFAIcon(faCheck);
export const CheckCheck = createFAIcon(faCheckDouble);
export const CheckCircle = createFAIcon(faCircleCheck);
export const CheckCircle2 = createFAIcon(faCircleCheck);
export const ChevronDown = createFAIcon(faChevronDown);
export const ChevronRight = createFAIcon(faChevronRight);
export const ChevronUp = createFAIcon(faChevronUp);
export const Clock = createFAIcon(faClock, farClock);
export const Coffee = createFAIcon(faMugSaucer);
export const Compass = createFAIcon(faCompass, farCompass);
export const Download = createFAIcon(faDownload);
export const Edit3 = createFAIcon(faPenToSquare);
export const ExternalLink = createFAIcon(faArrowUpRightFromSquare);
export const Eye = createFAIcon(faEye, farEye);
export const EyeOff = createFAIcon(faEyeSlash, farEyeSlash);
export const Flame = createFAIcon(faFire);
export const Heart = createFAIcon(faHeart, farHeart);
export const HelpCircle = createFAIcon(faCircleQuestion, farCircleQuestion);
export const Info = createFAIcon(faCircleInfo);
export const Layers = createFAIcon(faLayerGroup);
export const Lock = createFAIcon(faLock);
export const KeyRound = createFAIcon(faKey);
export const LogIn = createFAIcon(faRightToBracket);
export const LogOut = createFAIcon(faRightFromBracket);
export const Mail = createFAIcon(faEnvelope, farEnvelope);
export const MapPin = createFAIcon(faLocationDot);
export const Menu = createFAIcon(faBars);
export const MessageCircle = createFAIcon(faComment, farComment);
export const MessageSquare = createFAIcon(faCommentDots, farCommentDots);
export const Mic = createFAIcon(faMicrophone);
export const MicOff = createFAIcon(faMicrophoneSlash);
export const Moon = createFAIcon(faMoon, farMoon);
export const Music = createFAIcon(faMusic);
export const Pause = createFAIcon(faPause);
export const Phone = createFAIcon(faPhone);
export const PhoneOff = createFAIcon(faPhoneSlash);
export const Play = createFAIcon(faPlay);
export const Plus = createFAIcon(faPlus);
export const RefreshCw = createFAIcon(faArrowsRotate);
export const RotateCcw = createFAIcon(faRotateLeft);
export const Scale = createFAIcon(faScaleBalanced);
export const Send = createFAIcon(faPaperPlane);
export const Settings = createFAIcon(faGear);
export const Shield = createFAIcon(faShield);
export const ShieldCheck = createFAIcon(faShieldHalved);
export const Sliders = createFAIcon(faSliders);
export const Smartphone = createFAIcon(faMobileScreen);
export const Smile = createFAIcon(faFaceSmile, farFaceSmile);
export const Sparkles = createFAIcon(faWandMagicSparkles);
export const Square = createFAIcon(faSquare, farSquare);
export const Star = createFAIcon(faStar, farStar);
export const Sun = createFAIcon(faSun, farSun);
export const ToggleLeft = createFAIcon(faToggleOff);
export const ToggleRight = createFAIcon(faToggleOn);
export const Trash2 = createFAIcon(faTrashCan);
export const Trophy = createFAIcon(faTrophy);
export const User = createFAIcon(faUser, farUser);
export const Users = createFAIcon(faUsers);
export const Video = createFAIcon(faVideo);
export const VideoOff = createFAIcon(faVideoSlash);
export const Volume2 = createFAIcon(faVolumeHigh);
export const Wine = createFAIcon(faWineGlass);
export const X = createFAIcon(faXmark);
export const XCircle = createFAIcon(faCircleXmark);

// Also re-export FontAwesomeIcon and helper
export { FontAwesomeIcon, createFAIcon };
export default FontAwesomeIcon;
