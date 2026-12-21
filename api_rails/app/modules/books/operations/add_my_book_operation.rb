module Books
  module Operations
    class AddMyBookOperation
      def self.call(current_user:, params:)
        new(current_user: current_user, params: params).call
      end

      def initialize(current_user:, params:)
        @current_user = current_user
        @params = params
      end

      def call
        if @params[:product_key].present?
          add_from_catalog
        else
          create_new_book
        end
      end

      private

      def add_from_catalog
        pd = ProductDetail.find_by(product_key: @params[:product_key])
        template = Book.available.find_by(product_key: @params[:product_key])
        return { status: false, code: 404, data: nil, message: "Không tìm thấy sách trong catalog" } if template.blank? && pd.blank?

        existing = @current_user.my_books.find_by(product_key: @params[:product_key])
        return { status: true, code: 200, data: Books::Serializers::BookSerializer.represent(existing).as_json, message: "Sách đã có trong thư viện" } if existing.present?

        pd ||= ProductDetail.create!(product_key: @params[:product_key], owners_count: 1)
        book_name = @params[:name].presence || template&.name
        return { status: false, code: 422, data: nil, message: "Tên sách không được để trống" } if book_name.blank?

        book = @current_user.my_books.create!(
          name: book_name,
          author: @params[:author].presence || template&.author,
          description: @params[:description].presence || template&.description,
          isbn13: @params[:isbn13].presence || template&.isbn13,
          product_key: pd.product_key,
          product_detail: pd
        )
        pd.increment!(:owners_count)

        { status: true, code: 201, data: Books::Serializers::BookSerializer.represent(book).as_json, message: "Đã thêm sách vào thư viện" }
      end

      def create_new_book
        return { status: false, code: 422, data: nil, message: "Tên sách không được để trống" } if @params[:name].blank?

        key = "#{@params[:name].parameterize}-#{SecureRandom.hex(4)}"
        pd = ProductDetail.create!(product_key: key, owners_count: 1)
        book = @current_user.my_books.create!(
          name: @params[:name],
          author: @params[:author],
          description: @params[:description],
          isbn13: @params[:isbn13],
          product_key: key,
          product_detail: pd
        )

        { status: true, code: 201, data: Books::Serializers::BookSerializer.represent(book).as_json, message: "Đã tạo sách mới trong thư viện" }
      end
    end
  end
end
