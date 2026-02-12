export function SkipLinks(): JSX.Element {
  return (
    <div style={{ position: 'absolute', zIndex: 9999 }}>
      <a href='#main-content' className='skip-link'>Skip to main content</a>
      <a href='#primary-navigation' className='skip-link'>Skip to navigation</a>
      <a href='#global-search' className='skip-link'>Skip to search</a>
    </div>
  );
}
