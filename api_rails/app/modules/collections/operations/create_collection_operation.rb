module Collections
  module Operations
    class CreateCollectionOperation
      def self.call(current_user:, params:)
        col = current_user.collections.new(
          name: params[:name],
          description: params[:description],
          collection_type: params[:collection_type] || :collection,
          is_default: false
        )

        unless col.save
          return { status: false, code: 422, data: nil, message: col.errors.full_messages.to_sentence }
        end

        { status: true, code: 201, data: Collections::Serializers::CollectionSerializer.represent(col).as_json, message: "Đã tạo bộ sưu tập" }
      end
    end
  end
end
