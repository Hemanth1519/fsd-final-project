import React, { useState, useEffect } from 'react';
import { tagService } from '../services/tagService';

const TagFilter = ({ onTagsChange, selectedTags = [] }) => {
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadTags();
  }, []);

  const loadTags = async () => {
    setLoading(true);
    try {
      const tagsData = await tagService.getAllTags();
      setTags(tagsData);
    } catch (error) {
      console.error('Failed to load tags:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTagToggle = (tagId) => {
    const newSelectedTags = selectedTags.includes(tagId)
      ? selectedTags.filter((id) => id !== tagId)
      : [...selectedTags, tagId];
    
    onTagsChange(newSelectedTags);
  };

  if (loading) {
    return <div className="text-muted">Loading tags...</div>;
  }

  return (
    <div className="tag-filter mb-3">
      <label className="form-label fw-bold">Filter by Tags:</label>
      <div className="d-flex flex-wrap gap-2">
        {tags.map((tag) => (
          <button
            key={tag.id}
            className={`btn btn-sm ${
              selectedTags.includes(tag.id)
                ? 'btn-primary'
                : 'btn-outline-secondary'
            }`}
            onClick={() => handleTagToggle(tag.id)}
            style={
              selectedTags.includes(tag.id)
                ? { backgroundColor: tag.color, borderColor: tag.color }
                : { borderColor: tag.color, color: tag.color }
            }
          >
            {tag.name}
          </button>
        ))}
      </div>
    </div>
  );
};

export default TagFilter;
