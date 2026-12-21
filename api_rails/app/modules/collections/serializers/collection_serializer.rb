module Collections
  module Serializers
    class CollectionSerializer < Grape::Entity
      expose :id
      expose :name
      expose :slug
      expose :description
      expose :banner_url
      expose :collection_type
      expose :is_default
      expose :books_count
      expose :owner_id
      expose :created_at

      expose :owner do |col|
        col.owner ? { id: col.owner.id, name: col.owner.display_name, slug: col.owner.slug } : nil
      end
    end
  end
end
