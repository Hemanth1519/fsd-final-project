import React from 'react';

const TagBadge = ({ tags = [] }) => {
  if (!tags || tags.length === 0) {
    return null;
  }

  return (
    <div className="tag-badges d-flex flex-wrap gap-1 mb-2">
      {tags.map((tag) => (
        <span
          key={tag.id}
          className="badge"
          style={{ backgroundColor: tag.color }}
          title={tag.name}
        >
          {tag.name}
        </span>
      ))}
    </div>
  );
};

export default TagBadge;
