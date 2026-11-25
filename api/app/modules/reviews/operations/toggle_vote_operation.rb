module Reviews
  module Operations
    class ToggleVoteOperation
      def self.call(current_user:, params:)
        result = Reviews::Services::VoteToggleService.call(
          voter: current_user,
          votable_type: params[:votable_type],
          votable_id: params[:votable_id]
        )

        if result[:error]
          { status: false, code: 422, data: nil, message: result[:error] }
        else
          { status: true, code: 200, data: result, message: "OK" }
        end
      end
    end
  end
end
