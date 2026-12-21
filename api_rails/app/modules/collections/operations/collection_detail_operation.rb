module Collections
  module Operations
    class CollectionDetailOperation
      def self.call(slug:, params:)
        col = find_collection(slug: slug, user_slug: params[:user_slug])
        return { status: false, code: 404, data: nil, message: "Không tìm thấy bộ sưu tập" } if col.blank?

        page = (params[:page] || 1).to_i
        per_page = [(params[:per_page] || 20).to_i, 50].min
        pcs = col.product_collections.includes(product: [:product_detail, :attachments]).order(votes_count: :desc, id: :desc).page(page).per(per_page)

        items = pcs.map do |pc|
          next unless pc.product
          Books::Serializers::BookSerializer.represent(pc.product).as_json.merge(
            product_collection_id: pc.id,
            votes_count: pc.votes_count
          )
        end.compact

        data = Collections::Serializers::CollectionSerializer.represent(col).as_json.merge(
          items: items,
          meta: {
            current_page: pcs.current_page,
            total_pages: pcs.total_pages,
            total_count: pcs.total_count
          }
        )
        { status: true, code: 200, data: data, message: "OK" }
      end

      def self.find_collection(slug:, user_slug:)
        return Collection.find_by(id: slug) if slug.to_s.match?(/\A\d+\z/)

        scope = Collection.where(slug: slug)
        if user_slug.present?
          owner = User.find_by(slug: user_slug)
          return owner ? scope.find_by(owner_id: owner.id) : nil
        end

        scope.order(books_count: :desc, id: :asc).first
      end
    end
  end
end
