import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
}

const Card: React.FC<CardProps> = ({ children, className = '', ...props }) => {
  // A card that can be clicked is a button for the keyboard and screen readers too.
  const asButton: React.HTMLAttributes<HTMLDivElement> = props.onClick ? {
    role: 'button',
    tabIndex: 0,
    onKeyDown: e => {
      if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      e.currentTarget.click();
    },
  } : {};
  return (
    <div className={`bg-white rounded-xl shadow-md p-6 ${className}`} {...asButton} {...props}>
      {children}
    </div>
  );
};

export default Card;
