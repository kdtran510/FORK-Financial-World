type Stamp = 'simulate' | 'forks' | 'deck' | 'events' | 'pack' | 'market' | 'campus' | 'journal' | 'calendar' | 'music' | 'award'

export function PlannerStamp({ scene }: { scene: Stamp }) {
  return <svg className="planner-stamp" viewBox="0 0 64 32" shapeRendering="crispEdges" aria-hidden="true">
    <path fill="#76bfcc" d="M0 0H64V32H0Z"/>
    <path fill="#ffe48a" d="M41 4H51V6H53V16H51V18H41V16H39V6H41Z"/>
    <path fill="#fff7d7" d="M4 8H9V5H17V8H24V10H4ZM29 12H35V10H40V14H29Z"/>
    <path fill="#357881" d="M0 13H9V16H17V20H36V17H47V14H57V10H64V32H0Z"/>
    <path fill="#82b667" d="M0 18H12V21H23V23H42V20H57V18H64V32H0Z"/>
    <path fill="#214d47" d="M7 27V21H4V18H6V14H8V11H10V15H12V19H14V22H10V27ZM54 28V23H51V20H53V16H55V13H57V17H59V21H61V24H57V28Z"/>

    {(scene === 'simulate' || scene === 'forks') &&
      <path fill="#ffdc88" d="M27 32V28H30V25H23V22H17V20H24V22H32V24H35V22H41V20H48V22H43V24H38V26H35V29H37V32Z"/>}
    {scene === 'forks' && <g>
      <path fill="#55342c" d="M29 4H33V24H29ZM18 7H42V13H18ZM21 14H45V20H21Z"/>
      <path fill="#ffcc68" d="M15 9H17V7H19V6H40V11H19V13H17V11H15Z"/>
      <path fill="#fff0bf" d="M22 14H43V13H45V15H47V18H45V20H43V19H22Z"/>
    </g>}
    {scene === 'deck' && <g stroke="#472e32" strokeWidth="2">
      <path fill="#ef9253" d="M18 9H32V27H18Z"/>
      <path fill="#70afab" d="M32 9H46V27H32Z"/>
      <path fill="#fff1bf" d="M24 5H40V26H24Z"/>
      <path fill="#b54436" stroke="none" d="M30 9H34V12H37V15H34V18H30V15H27V12H30Z"/>
      <path d="M28 22H36"/>
    </g>}
    {scene === 'events' && <g>
      <path fill="#52302c" d="M29 18H35V31H29ZM18 8H45V24H18Z"/>
      <path fill="#fff3c8" d="M20 10H43V22H20Z"/>
      <path fill="#c57a4d" d="M20 10H24V12H28V14H35V12H39V10H43V12H40V14H36V16H27V14H23V12H20Z"/>
      <path fill="#c94434" d="M40 4H49V10H43V17H40Z"/>
    </g>}
    {scene === 'pack' && <g>
      <path fill="#462f26" d="M26 8V3H38V8H42V11H45V18H48V28H16V18H19V11H22V8Z"/>
      <path fill="#b56938" d="M21 12H43V26H21ZM18 20H21V26H18ZM43 20H46V26H43Z"/>
      <path fill="#86402a" d="M23 18H41V26H23Z"/>
      <path fill="#e59a51" d="M23 10H41V16H23ZM25 19H39V21H25Z"/>
      <path fill="#ffdb81" d="M29 14H35V18H29ZM28 5H36V8H28Z"/>
    </g>}
    {scene === 'market' && <g>
      <path fill="#243448" d="M12 17H19L25 9H40L46 17H53V25H12Z"/>
      <path fill="#ec6942" d="M13 18H51V23H13Z"/>
      <path fill="#ffebba" d="M22 16L26 11H31V16ZM33 11H39L43 16H33ZM48 19H52V21H48Z"/>
      <path fill="#243448" d="M18 21H26V28H18ZM39 21H47V28H39Z"/>
      <path fill="#acbfcd" d="M20 23H24V26H20ZM41 23H45V26H41Z"/>
    </g>}
    {scene === 'campus' && <g>
      <path fill="#52362c" d="M16 6H48V24H45V30H42V24H22V30H19V24H16Z"/>
      <path fill="#bd7242" d="M18 8H46V22H18Z"/>
      <path fill="#fff3be" d="M20 10H31V20H20ZM34 12H44V19H34Z"/>
      <path fill="#95382e" d="M24 9H27V12H24ZM38 11H41V14H38Z"/>
      <path fill="#886043" d="M22 14H29V15H22ZM22 17H27V18H22ZM36 16H42V17H36Z"/>
    </g>}
    {scene === 'journal' && <g>
      <path fill="#513128" d="M12 7H29V9H35V7H52V26H35V28H29V26H12Z"/>
      <path fill="#fff1bf" d="M14 9H28V11H31V25H28V24H14ZM33 11H36V9H50V24H36V25H33Z"/>
      <path fill="#b37b48" d="M17 13H27V15H17ZM17 18H27V20H17ZM37 18H47V20H37Z"/>
      <path fill="#bb4436" d="M40 8H45V16H40Z"/>
    </g>}
    {scene === 'calendar' && <g>
      <path fill="#4b312a" d="M18 5H46V28H18Z"/>
      <path fill="#fff5dc" d="M20 12H44V26H20Z"/>
      <path fill="#c04c33" d="M20 7H44V12H20Z"/>
      <path fill="#ffcf64" d="M24 3H27V9H24ZM37 3H40V9H37Z"/>
      <path fill="#21654e" d="M25 17H28V20H31V23H28V22H25ZM31 20H33V18H35V16H37V14H40V17H38V19H36V21H34V23H31Z"/>
    </g>}
    {scene === 'music' && <g>
      <path fill="#213947" d="M24 7H31V5H38V3H45V22H42V25H35V19H38V17H41V10H35V12H28V25H25V28H18V22H21V20H24Z"/>
      <path fill="#ffcf61" d="M19 23H22V21H26V24H24V26H19ZM36 20H39V18H43V21H41V23H36Z"/>
    </g>}
    {scene === 'award' && <g>
      <path fill="#65382c" d="M16 6H22V4H42V6H48V15H44V18H39V21H35V24H41V29H23V24H29V21H25V18H20V15H16Z"/>
      <path fill="#ed9d36" d="M18 8H46V14H42V16H22V14H18ZM27 17H37V20H33V25H39V27H25V25H31V20H27Z"/>
      <path fill="#ffe078" d="M24 6H40V16H37V18H27V16H24Z"/>
      <path fill="#fff7cf" d="M27 8H30V14H27Z"/>
    </g>}
  </svg>
}
